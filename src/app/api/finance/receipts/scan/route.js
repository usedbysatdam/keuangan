/**
 * POST /api/finance/receipts/scan
 * Authenticated multipart upload -> validated image -> OCR provider ->
 * receipt parser/validator -> streamed progress + structured draft.
 * OCR credentials and raw receipt text never leave the server.
 */

import crypto from "node:crypto";
import { getAuthenticatedUser } from "@/lib/utils/supabase-server";
import {
  MAX_RECEIPT_IMAGE_BYTES,
  ReceiptImageError,
  preprocessReceiptImage,
  validateReceiptImageBuffer,
} from "@/features/finance/receipt-scanner/services/image-processor";
import { recognizeReceipt } from "@/features/finance/receipt-scanner/services/receipt-ocr";
import { OcrProviderError } from "@/features/finance/receipt-scanner/services/ocr-providers";
import { parseReceipt } from "@/features/finance/receipt-scanner/services/receipt-parser";
import {
  normalizeReceiptDraft,
  validateReceiptDraft,
} from "@/features/finance/receipt-scanner/services/receipt-validator";
import { findDuplicateReceipts } from "@/features/finance/receipt-scanner/services/receipt-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
};

function jsonError(status, code, message, extra = {}) {
  return Response.json({ error: code, message, ...extra }, { status, headers: NO_STORE_HEADERS });
}

function publicError(error) {
  if (error instanceof ReceiptImageError) {
    return { code: error.code, message: error.publicMessage, status: error.status };
  }
  if (error instanceof OcrProviderError) {
    return { code: error.code, message: error.publicMessage, status: error.status };
  }
  if (error?.code === "OCR_TIMEOUT") {
    return {
      code: "OCR_TIMEOUT",
      message: "Pemrosesan OCR melewati batas waktu. Coba lagi dengan gambar yang lebih jelas.",
      status: 504,
    };
  }
  return {
    code: "SCAN_FAILED",
    message: "Struk gagal diproses. Coba lagi atau gunakan gambar lain.",
    status: 500,
  };
}

export async function POST(request) {
  let auth;
  try {
    auth = await getAuthenticatedUser(request);
  } catch {
    return jsonError(500, "AUTH_UNAVAILABLE", "Layanan autentikasi sedang tidak tersedia.");
  }
  if (!auth?.user || !auth.supabase) {
    return jsonError(401, "AUTH_REQUIRED", "Silakan masuk untuk memindai struk.");
  }
  const { user, supabase } = auth;

  const declaredLength = Number(request.headers.get("content-length"));
  if (
    Number.isFinite(declaredLength) &&
    declaredLength > MAX_RECEIPT_IMAGE_BYTES + 1024 * 1024
  ) {
    return jsonError(413, "FILE_TOO_LARGE", "Ukuran gambar melebihi batas 10MB.");
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return jsonError(400, "INVALID_FORM", "Permintaan unggah tidak valid.");
  }

  const file = form.get("image");
  if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") {
    return jsonError(400, "IMAGE_REQUIRED", "Pilih gambar struk terlebih dahulu.");
  }

  let originalBuffer;
  try {
    originalBuffer = Buffer.from(await file.arrayBuffer());
  } catch {
    return jsonError(400, "IMAGE_READ_FAILED", "Gambar tidak dapat dibaca.");
  }

  let imageMeta;
  try {
    imageMeta = validateReceiptImageBuffer(originalBuffer, file.type || "");
  } catch (error) {
    const info = publicError(error);
    return jsonError(info.status, info.code, info.message);
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const send = (payload) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
        } catch {
          closed = true;
        }
      };
      const progress = (step, label) => send({ type: "progress", step, label });

      try {
        progress("uploading", "Mengunggah struk");
        const processed = await preprocessReceiptImage(originalBuffer);
        const imageHash = crypto.createHash("sha256").update(processed.buffer).digest("hex");

        progress("reading", "Membaca teks struk");
        const ocr = await recognizeReceipt(processed.buffer, { mime: processed.mime });
        const rawText = String(ocr.text || "").trim();

        if (rawText.length < 8) {
          send({
            type: "error",
            code: "OCR_EMPTY",
            message:
              "Teks struk tidak terbaca. Coba foto ulang dengan pencahayaan cukup dan seluruh struk terlihat.",
          });
          return;
        }

        progress("extracting", "Mengambil informasi transaksi");
        const parsed = parseReceipt(rawText, { confidence: ocr.confidence });
        const draft = normalizeReceiptDraft(parsed);

        if (
          !draft.merchant &&
          draft.total === null &&
          draft.transaction_date === null &&
          draft.items.length === 0
        ) {
          send({
            type: "error",
            code: "OCR_UNREADABLE",
            message:
              "Informasi struk tidak dapat dikenali. Pastikan gambar fokus dan tidak buram, lalu coba lagi.",
          });
          return;
        }

        progress("checking", "Memeriksa total transaksi");
        const validation = validateReceiptDraft(draft);
        const duplicateResult = await findDuplicateReceipts(supabase, user.id, {
          receipt: draft,
          imageHash,
        });

        progress("preparing", "Menyiapkan detail pengeluaran");
        send({
          type: "result",
          data: {
            draft,
            validation,
            duplicates: duplicateResult,
            ocr: {
              provider: ocr.provider,
              confidence: ocr.confidence,
            },
            image: {
              hash: imageHash,
              mime: imageMeta.mime,
              width: processed.width,
              height: processed.height,
              processed_size: processed.size,
              original_size: originalBuffer.length,
            },
            scan_token: crypto.randomUUID(),
          },
        });
      } catch (error) {
        const info = publicError(error);
        send({ type: "error", code: info.code, message: info.message });
      } finally {
        closed = true;
        try {
          controller.close();
        } catch {
          // Stream already closed/cancelled by client.
        }
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      ...NO_STORE_HEADERS,
      "Content-Type": "application/x-ndjson; charset=utf-8",
    },
  });
}
