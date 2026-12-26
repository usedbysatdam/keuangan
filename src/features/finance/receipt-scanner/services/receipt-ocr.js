/**
 * OCR orchestration boundary. The rest of the app calls recognizeReceipt()
 * and never depends on a specific OCR vendor.
 */

import { normalizeText } from "../utils/normalize-receipt.js";
import {
  OcrProviderError,
  recognizeWithProvider,
  resolveOcrProvider,
} from "./ocr-providers.js";

export function getOcrTimeoutMs() {
  const configured = Number(process.env.RECEIPT_OCR_TIMEOUT_MS);
  return Number.isFinite(configured) && configured >= 5000 ? configured : 45000;
}

export function getActiveOcrProviderInfo() {
  try {
    return { provider: resolveOcrProvider(), configured: true };
  } catch (error) {
    return {
      provider: null,
      configured: false,
      message: error?.publicMessage || "Penyedia OCR tidak dikonfigurasi.",
    };
  }
}

export async function recognizeReceipt(buffer, { mime = "image/jpeg", provider } = {}) {
  const providerName = resolveOcrProvider(provider);
  const timeoutMs = getOcrTimeoutMs();
  const controller = new AbortController();
  let timer;

  const timeoutPromise = new Promise((_, reject) => {
    const onAbort = () => {
      reject(
        new OcrProviderError(
          "OCR_TIMEOUT",
          "Pemrosesan OCR melewati batas waktu. Coba lagi dengan gambar yang lebih jelas.",
          504
        )
      );
    };
    if (controller.signal.aborted) {
      onAbort();
    } else {
      controller.signal.addEventListener("abort", onAbort, { once: true });
    }
  });

  timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const result = await Promise.race([
      recognizeWithProvider(providerName, buffer, { mime, signal: controller.signal }),
      timeoutPromise,
    ]);

    const text = normalizeText(result.text);
    return {
      text,
      confidence: result.confidence === undefined ? null : result.confidence,
      provider: result.provider || providerName,
      timeout_ms: timeoutMs,
    };
  } finally {
    clearTimeout(timer);
  }
}
