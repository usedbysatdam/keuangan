/**
 * Replaceable OCR provider adapters.
 * Supported providers: local Tesseract.js (no external transfer by default),
 * OCR.space (API key), and Google Cloud Vision (API key or OAuth token).
 * All credentials are read from server-only environment variables.
 */

import os from "node:os";
import path from "node:path";
import { createWorker } from "tesseract.js";

export class OcrProviderError extends Error {
  constructor(code, message, status = 502) {
    super(message);
    this.name = "OcrProviderError";
    this.code = code;
    this.status = status;
    this.publicMessage = message;
  }
}

const PROVIDER_NAMES = ["google", "ocrspace", "tesseract"];

export function resolveOcrProvider(explicitProvider) {
  const configured = String(
    explicitProvider || process.env.RECEIPT_OCR_PROVIDER || "auto"
  )
    .toLowerCase()
    .trim();

  if (PROVIDER_NAMES.includes(configured)) return configured;
  if (configured !== "auto") {
    throw new OcrProviderError(
      "OCR_PROVIDER_INVALID",
      "Penyedia OCR tidak dikenali. Gunakan google, ocrspace, tesseract, atau auto.",
      500
    );
  }

  if (process.env.GOOGLE_CLOUD_VISION_API_KEY || process.env.GOOGLE_CLOUD_ACCESS_TOKEN) {
    return "google";
  }
  if (process.env.OCR_SPACE_API_KEY) return "ocrspace";
  return "tesseract";
}

function clampConfidence(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return null;
  return Math.max(0, Math.min(100, Math.round(numeric * 10) / 10));
}

async function runGoogleVision(buffer, { signal } = {}) {
  const apiKey = process.env.GOOGLE_CLOUD_VISION_API_KEY;
  const accessToken = process.env.GOOGLE_CLOUD_ACCESS_TOKEN;
  if (!apiKey && !accessToken) {
    throw new OcrProviderError(
      "OCR_NOT_CONFIGURED",
      "Google Cloud Vision belum dikonfigurasi di server.",
      503
    );
  }

  const endpoint = apiKey
    ? `https://vision.googleapis.com/v1/images:annotate?key=${encodeURIComponent(apiKey)}`
    : "https://vision.googleapis.com/v1/images:annotate";
  const headers = { "Content-Type": "application/json" };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  let response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers,
      signal,
      body: JSON.stringify({
        requests: [
          {
            image: { content: buffer.toString("base64") },
            features: [{ type: "DOCUMENT_TEXT_DETECTION" }],
            imageContext: { languageHints: ["id", "en"] },
          },
        ],
      }),
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new OcrProviderError("OCR_TIMEOUT", "Pemrosesan OCR melewati batas waktu.", 504);
    }
    throw new OcrProviderError("OCR_NETWORK_ERROR", "Tidak dapat menghubungi layanan OCR.", 502);
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new OcrProviderError(
        "OCR_AUTH_FAILED",
        "Kredensial layanan OCR ditolak. Periksa konfigurasi server.",
        502
      );
    }
    if (response.status === 429) {
      throw new OcrProviderError(
        "OCR_RATE_LIMITED",
        "Layanan OCR sedang sibuk. Coba lagi beberapa saat.",
        503
      );
    }
    throw new OcrProviderError("OCR_FAILED", "Layanan OCR gagal memproses gambar.", 502);
  }

  const result = payload?.responses?.[0];
  if (result?.error) {
    throw new OcrProviderError("OCR_FAILED", "Layanan OCR tidak dapat membaca gambar.", 422);
  }
  const annotation = result?.fullTextAnnotation;
  const text = annotation?.text || result?.textAnnotations?.[0]?.description || "";
  let confidence = null;
  if (Number.isFinite(annotation?.pages?.[0]?.confidence)) {
    confidence = clampConfidence(annotation.pages[0].confidence * 100);
  }
  return { text, confidence, provider: "google-vision" };
}

async function runOcrSpace(buffer, { mime = "image/jpeg", signal } = {}) {
  const apiKey = process.env.OCR_SPACE_API_KEY;
  if (!apiKey) {
    throw new OcrProviderError(
      "OCR_NOT_CONFIGURED",
      "OCR.space belum dikonfigurasi di server.",
      503
    );
  }

  const form = new FormData();
  form.append("base64Image", `data:${mime};base64,${buffer.toString("base64")}`);
  form.append("language", process.env.OCR_SPACE_LANGUAGE || "eng");
  form.append("OCREngine", process.env.OCR_SPACE_ENGINE || "2");
  form.append("isTable", "true");
  form.append("scale", "true");
  form.append("detectOrientation", "true");
  form.append("isOverlayRequired", "false");

  let response;
  try {
    response = await fetch("https://api.ocr.space/parse/image", {
      method: "POST",
      headers: { apikey: apiKey },
      body: form,
      signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new OcrProviderError("OCR_TIMEOUT", "Pemrosesan OCR melewati batas waktu.", 504);
    }
    throw new OcrProviderError("OCR_NETWORK_ERROR", "Tidak dapat menghubungi layanan OCR.", 502);
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new OcrProviderError(
        "OCR_AUTH_FAILED",
        "Kredensial layanan OCR ditolak. Periksa konfigurasi server.",
        502
      );
    }
    if (response.status === 429) {
      throw new OcrProviderError(
        "OCR_RATE_LIMITED",
        "Layanan OCR sedang sibuk. Coba lagi beberapa saat.",
        503
      );
    }
    throw new OcrProviderError("OCR_FAILED", "Layanan OCR gagal memproses gambar.", 502);
  }
  if (payload?.IsErroredOnProcessing) {
    const message = Array.isArray(payload.ErrorMessage)
      ? payload.ErrorMessage.join(" ")
      : String(payload.ErrorMessage || "");
    if (/limit|quota|exceed/i.test(message)) {
      throw new OcrProviderError(
        "OCR_RATE_LIMITED",
        "Kuota layanan OCR habis. Coba lagi nanti atau gunakan penyedia lain.",
        503
      );
    }
    throw new OcrProviderError("OCR_FAILED", "Layanan OCR tidak dapat membaca gambar.", 422);
  }
  const text = (payload?.ParsedResults || [])
    .map((item) => item?.ParsedText || "")
    .filter(Boolean)
    .join("\n");

  return { text, confidence: null, provider: "ocrspace" };
}

async function runTesseract(buffer, { signal } = {}) {
  const languages = String(process.env.TESSERACT_LANGUAGES || "eng")
    .split(/[+,]/)
    .map((item) => item.trim())
    .filter(Boolean);
  const cachePath =
    process.env.RECEIPT_OCR_CACHE_DIR || path.join(os.tmpdir(), "educrazy-tesseract-cache");

  let worker = null;
  let aborted = false;
  const abortHandler = () => {
    aborted = true;
    if (worker) {
      worker.terminate().catch(() => {});
    }
  };
  if (signal) {
    if (signal.aborted) {
      throw new OcrProviderError("OCR_TIMEOUT", "Pemrosesan OCR melewati batas waktu.", 504);
    }
    signal.addEventListener("abort", abortHandler, { once: true });
  }

  try {
    worker = await createWorker(languages, 1, {
      cachePath,
      logger: () => {},
      errorHandler: () => {},
    });
    if (aborted) {
      throw new OcrProviderError("OCR_TIMEOUT", "Pemrosesan OCR melewati batas waktu.", 504);
    }
    await worker.setParameters({ preserve_interword_spaces: "1" });
    const { data } = await worker.recognize(buffer);
    if (aborted) {
      throw new OcrProviderError("OCR_TIMEOUT", "Pemrosesan OCR melewati batas waktu.", 504);
    }
    return {
      text: data?.text || "",
      confidence: clampConfidence(data?.confidence),
      provider: "tesseract",
    };
  } catch (error) {
    if (error instanceof OcrProviderError) throw error;
    if (aborted) {
      throw new OcrProviderError("OCR_TIMEOUT", "Pemrosesan OCR melewati batas waktu.", 504);
    }
    throw new OcrProviderError(
      "OCR_ENGINE_ERROR",
      "Mesin OCR gagal membaca gambar. Coba lagi atau gunakan gambar yang lebih jelas.",
      502
    );
  } finally {
    if (signal) signal.removeEventListener("abort", abortHandler);
    if (worker) {
      worker.terminate().catch(() => {});
    }
  }
}

export async function recognizeWithProvider(providerName, buffer, options = {}) {
  switch (providerName) {
    case "google":
      return runGoogleVision(buffer, options);
    case "ocrspace":
      return runOcrSpace(buffer, options);
    case "tesseract":
      return runTesseract(buffer, options);
    default:
      throw new OcrProviderError("OCR_PROVIDER_INVALID", "Penyedia OCR tidak dikenali.", 500);
  }
}
