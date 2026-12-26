/**
 * POST /api/finance/receipts/confirm
 * Authenticated multipart confirm: validates edited receipt, checks possible
 * duplicates, stores the private receipt image, and atomically creates the
 * receipt_scan, receipt_items, and Finance Tracker transaction via RPC.
 */

import crypto from "node:crypto";
import { getAuthenticatedUser } from "@/lib/utils/supabase-server";
import {
  MAX_RECEIPT_IMAGE_BYTES,
  ReceiptImageError,
  isStorageEnabled,
  prepareReceiptImageForStorage,
  validateReceiptImageBuffer,
} from "@/features/finance/receipt-scanner/services/image-processor";
import {
  normalizeReceiptDraft,
  validateReceiptDraft,
} from "@/features/finance/receipt-scanner/services/receipt-validator";
import {
  findDuplicateReceipts,
  findReceiptByClientToken,
  removeReceiptImage,
  uploadReceiptImage,
} from "@/features/finance/receipt-scanner/services/receipt-repository";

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

function parseJsonObject(value) {
  if (!value) return null;
  if (typeof value === "object") return value;
  try {
    const parsed = JSON.parse(String(value));
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

const MULTIPART_OVERHEAD_BYTES = 1024 * 1024;

function jakartaTodayKey() {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const get = (type) => parts.find((part) => part.type === type)?.value;
    const year = get("year");
    const month = get("month");
    const day = get("day");
    if (year && month && day) return `${year}-${month}-${day}`;
  } catch {
    // Fall through to UTC date.
  }
  return new Date().toISOString().slice(0, 10);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeToken(value) {
  const token = String(value || "").trim();
  return UUID_RE.test(token) ? token : null;
}

function rpcResult(value) {
  if (!value) return null;
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return null;
    }
  }
  return typeof value === "object" ? value : null;
}

export async function POST(request) {
  let auth;
  try {
    auth = await getAuthenticatedUser(request);
  } catch {
    return jsonError(500, "AUTH_UNAVAILABLE", "Layanan autentikasi sedang tidak tersedia.");
  }
  if (!auth?.user || !auth.supabase) {
    return jsonError(401, "AUTH_REQUIRED", "Silakan masuk untuk menyimpan struk.");
  }
  const { user, supabase } = auth;

  const declaredLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_RECEIPT_IMAGE_BYTES + MULTIPART_OVERHEAD_BYTES) {
    return jsonError(413, "FILE_TOO_LARGE", "Ukuran gambar melebihi batas 10MB.");
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return jsonError(400, "INVALID_FORM", "Permintaan simpan tidak valid.");
  }

  const payload = parseJsonObject(form.get("payload"));
  if (!payload || !payload.receipt || typeof payload.receipt !== "object") {
    return jsonError(400, "INVALID_PAYLOAD", "Data struk tidak lengkap.");
  }

  const receiptInput = payload.receipt;
  const validation = validateReceiptDraft(receiptInput, { todayKey: jakartaTodayKey() });
  if (!validation.valid) {
    return jsonError(422, "VALIDATION_FAILED", "Periksa kembali data struk yang ditandai.", {
      errors: validation.errors,
      warnings: validation.warnings,
    });
  }

  const receipt = normalizeReceiptDraft(receiptInput);
  const clientToken = normalizeToken(payload.client_token);
  const allowDuplicate = payload.allow_duplicate === true;
  const imageHash = /^[a-f0-9]{64}$/i.test(String(payload.image_hash || ""))
    ? String(payload.image_hash).toLowerCase()
    : null;
  const ocrProvider = String(payload.ocr_provider || "").slice(0, 40) || null;
  const ocrConfidence = Number.isFinite(Number(payload.ocr_confidence))
    ? Math.max(0, Math.min(100, Number(payload.ocr_confidence)))
    : null;

  // Idempotency: if this exact scan token was already saved, return it.
  if (clientToken) {
    try {
      const existing = await findReceiptByClientToken(supabase, user.id, clientToken);
      if (existing) {
        let transaction = null;
        if (existing.transaction_id) {
          const { data: txRow } = await supabase
            .from("transactions")
            .select("id, data")
            .eq("id", existing.transaction_id)
            .maybeSingle();
          transaction = txRow?.data || null;
        }
        return Response.json(
          {
            ok: true,
            duplicate_request: true,
            receipt_scan_id: existing.id,
            transaction_id: existing.transaction_id,
            transaction,
            receipt: { ...receipt, id: existing.id },
          },
          { status: 200, headers: NO_STORE_HEADERS }
        );
      }
    } catch {
      // Table not migrated yet; the RPC below will return a clear setup error.
    }
  }

  // Possible duplicate check before writing anything. Never silently discard:
  // the client receives matches and can resubmit with allow_duplicate=true.
  if (!allowDuplicate) {
    const duplicates = await findDuplicateReceipts(supabase, user.id, {
      receipt,
      imageHash,
    });
    if (duplicates.matches.length > 0) {
      return jsonError(
        409,
        "POSSIBLE_DUPLICATE",
        "Struk ini terlihat sama dengan pengeluaran yang sudah tercatat. Periksa lalu pilih Simpan Tetap jika bukan duplikat.",
        { matches: duplicates.matches }
      );
    }
  }

  // Save the receipt image privately. sharp re-encodes and strips EXIF/GPS.
  let imagePath = null;
  const imageFile = form.get("image");
  if (isStorageEnabled() && imageFile && typeof imageFile !== "string" && typeof imageFile.arrayBuffer === "function") {
    let storedBuffer;
    try {
      const raw = Buffer.from(await imageFile.arrayBuffer());
      validateReceiptImageBuffer(raw, imageFile.type || "");
      storedBuffer = await prepareReceiptImageForStorage(raw);
    } catch (error) {
      if (error instanceof ReceiptImageError) {
        return jsonError(error.status, error.code, error.publicMessage);
      }
      return jsonError(422, "INVALID_IMAGE", "Gambar struk tidak dapat diproses.");
    }

    try {
      imagePath = await uploadReceiptImage(supabase, user.id, storedBuffer.buffer);
    } catch (error) {
      if (error?.code === "STORAGE_BUCKET_MISSING") {
        return jsonError(
          503,
          "STORAGE_NOT_READY",
          "Penyimpanan gambar struk belum siap. Terapkan migrasi Supabase terlebih dahulu."
        );
      }
      return jsonError(502, "STORAGE_FAILED", "Gagal menyimpan gambar struk. Coba lagi.");
    }
  }

  const rpcPayload = {
    client_token: clientToken,
    allow_duplicate: allowDuplicate,
    image_hash: imageHash,
    receipt_image_path: imagePath,
    ocr_provider: ocrProvider,
    ocr_confidence: ocrConfidence,
    parser_version: String(payload.parser_version || receiptInput.parser_version || "1.0").slice(0, 20),
    receipt: {
      ...receipt,
      items: receipt.items.map((item, index) => ({
        name: item.name,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_price: item.total_price,
        position: index,
      })),
    },
  };

  let rpcResponse;
  try {
    rpcResponse = await supabase.rpc("confirm_receipt_scan", { p_payload: rpcPayload });
  } catch {
    if (imagePath) await removeReceiptImage(supabase, imagePath);
    return jsonError(500, "SAVE_FAILED", "Pengeluaran gagal disimpan. Coba lagi.");
  }

  if (rpcResponse.error) {
    if (imagePath) await removeReceiptImage(supabase, imagePath);
    const error = rpcResponse.error;
    if (error.code === "PGRST202" || error.code === "42P01" || /confirm_receipt_scan/.test(error.message || "")) {
      return jsonError(
        503,
        "DB_NOT_READY",
        "Fitur pemindai struk belum siap di database. Terapkan migrasi Supabase terlebih dahulu."
      );
    }
    if (error.code === "P0001" && /AUTH_REQUIRED/i.test(error.message || "")) {
      return jsonError(401, "AUTH_REQUIRED", "Sesi berakhir. Silakan masuk kembali.");
    }
    if (error.code === "23514" || error.code === "23503" || error.code === "22P02") {
      return jsonError(422, "VALIDATION_FAILED", "Data struk tidak lolos validasi database.");
    }
    return jsonError(500, "SAVE_FAILED", "Pengeluaran gagal disimpan. Coba lagi.");
  }

  const result = rpcResult(rpcResponse.data);
  if (!result) {
    if (imagePath) await removeReceiptImage(supabase, imagePath);
    return jsonError(500, "SAVE_FAILED", "Pengeluaran gagal disimpan. Coba lagi.");
  }

  // Race-safe duplicate returned by the RPC (no rows were inserted).
  if (result.duplicate_request && !result.transaction) {
    if (imagePath) await removeReceiptImage(supabase, imagePath);
    return jsonError(
      409,
      "POSSIBLE_DUPLICATE",
      "Struk ini terlihat sama dengan pengeluaran yang sudah tercatat. Periksa lalu pilih Simpan Tetap jika bukan duplikat.",
      { matches: result.duplicate_matches || [] }
    );
  }

  if (!result.transaction) {
    if (imagePath) await removeReceiptImage(supabase, imagePath);
    return jsonError(500, "SAVE_FAILED", "Pengeluaran gagal disimpan. Coba lagi.");
  }

  if (result.duplicate_request && imagePath) {
    // The RPC found an existing idempotent save created concurrently; drop
    // the redundant uploaded image.
    await removeReceiptImage(supabase, imagePath);
  }

  return Response.json(
    {
      ok: true,
      duplicate_request: Boolean(result.duplicate_request),
      receipt_scan_id: result.receipt_scan_id,
      transaction_id: result.transaction_id,
      transaction: result.transaction,
      receipt: result.receipt || { ...receipt, id: result.receipt_scan_id },
      image_stored: Boolean(imagePath) && !result.duplicate_request,
    },
    { status: result.duplicate_request ? 200 : 201, headers: NO_STORE_HEADERS }
  );
}
