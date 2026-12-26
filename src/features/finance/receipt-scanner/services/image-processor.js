/**
 * Receipt image validation and preprocessing (server-side only).
 * Uses sharp to auto-orient, bound resolution, remove alpha, and strip EXIF
 * metadata before OCR or private storage.
 */

import sharp from "sharp";

export const MAX_RECEIPT_IMAGE_BYTES = Number(process.env.RECEIPT_MAX_IMAGE_BYTES) || 10 * 1024 * 1024;
export const RECEIPT_IMAGE_BUCKET = "receipt-images";

const SUPPORTED = {
  "image/jpeg": { ext: "jpg", label: "JPG/JPEG" },
  "image/png": { ext: "png", label: "PNG" },
  "image/webp": { ext: "webp", label: "WEBP" },
};

export class ReceiptImageError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
    this.publicMessage = message;
  }
}

export function detectImageMime(buffer) {
  if (!buffer || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export function validateReceiptImageBuffer(buffer, declaredMime = "") {
  if (!buffer || buffer.length === 0) {
    throw new ReceiptImageError("EMPTY_FILE", "File gambar kosong.");
  }
  if (buffer.length > MAX_RECEIPT_IMAGE_BYTES) {
    const limitMb = Math.round((MAX_RECEIPT_IMAGE_BYTES / (1024 * 1024)) * 10) / 10;
    throw new ReceiptImageError(
      "FILE_TOO_LARGE",
      `Ukuran gambar melebihi batas ${limitMb}MB.`,
      413
    );
  }
  const mime = detectImageMime(buffer);
  if (!mime || !SUPPORTED[mime]) {
    throw new ReceiptImageError(
      "UNSUPPORTED_IMAGE_TYPE",
      "Format gambar tidak didukung. Gunakan JPG, JPEG, PNG, atau WEBP.",
      415
    );
  }
  const normalizedDeclared = String(declaredMime || "").toLowerCase().trim();
  // Browsers sometimes send image/jpg; accept it as an alias for JPEG.
  const declared = normalizedDeclared === "image/jpg" ? "image/jpeg" : normalizedDeclared;
  if (declared && declared.startsWith("image/") && declared !== mime) {
    throw new ReceiptImageError(
      "IMAGE_TYPE_MISMATCH",
      "Isi file tidak sesuai dengan tipe gambar yang diklaim.",
      415
    );
  }
  return { mime, ...SUPPORTED[mime] };
}

export async function preprocessReceiptImage(buffer) {
  const maxDimension = Number(process.env.RECEIPT_IMAGE_MAX_DIMENSION) || 2200;
  try {
    const { data, info } = await sharp(buffer, {
      failOn: "error",
      limitInputPixels: 50_000_000,
    })
      .rotate()
      .resize({
        width: maxDimension,
        height: maxDimension,
        fit: "inside",
        withoutEnlargement: true,
      })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 90, mozjpeg: true })
      .toBuffer({ resolveWithObject: true });

    if (!info.width || !info.height || info.width < 32 || info.height < 32) {
      throw new ReceiptImageError(
        "IMAGE_TOO_SMALL",
        "Gambar terlalu kecil untuk dibaca. Ambil foto struk dengan resolusi lebih tinggi."
      );
    }

    return {
      buffer: data,
      mime: "image/jpeg",
      width: info.width,
      height: info.height,
      size: data.length,
    };
  } catch (error) {
    if (error instanceof ReceiptImageError) throw error;
    throw new ReceiptImageError(
      "INVALID_IMAGE",
      "Gambar tidak dapat dibaca. Coba unggah foto struk lain.",
      422
    );
  }
}

export async function prepareReceiptImageForStorage(buffer) {
  const { data, info } = await sharp(buffer, {
    failOn: "error",
    limitInputPixels: 50_000_000,
  })
    .rotate()
    .resize({
      width: 2200,
      height: 2200,
      fit: "inside",
      withoutEnlargement: true,
    })
    .flatten({ background: "#ffffff" })
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer({ resolveWithObject: true });

  return { buffer: data, width: info.width, height: info.height, mime: "image/jpeg" };
}

export function isStorageEnabled() {
  return String(process.env.RECEIPT_IMAGE_STORAGE_ENABLED ?? "true").toLowerCase() !== "false";
}
