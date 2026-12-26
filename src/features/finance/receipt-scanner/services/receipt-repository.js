/**
 * Server-side receipt persistence helpers. All queries are scoped to the
 * authenticated user_id in addition to database RLS.
 */

import crypto from "node:crypto";
import { RECEIPT_IMAGE_BUCKET } from "./image-processor.js";

function normalizeMerchant(value) {
  return String(value ?? "").toLowerCase().replace(/\s+/g, " ").trim();
}

function normalizeCode(value) {
  return String(value ?? "").toUpperCase().replace(/\s+/g, "").trim();
}

const DUPLICATE_COLUMNS =
  "id, merchant_name, receipt_number, transaction_date, total_amount, image_hash, transaction_id, created_at";

/**
 * Compare a draft against the user's recent receipt scans using:
 * image fingerprint, receipt number, and merchant + date + total.
 * Returns available:false when the receipt_scans table is not migrated yet,
 * so scanning/OCR can still proceed (confirm will surface the setup error).
 */
export async function findDuplicateReceipts(supabase, userId, { receipt, imageHash } = {}) {
  try {
    const { data, error } = await supabase
      .from("receipt_scans")
      .select(DUPLICATE_COLUMNS)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) {
      return { available: false, matches: [] };
    }

    const code = normalizeCode(receipt?.receipt_number);
    const merchant = normalizeMerchant(receipt?.merchant);
    const date = receipt?.transaction_date || null;
    const total = Number(receipt?.total);
    const matches = [];

    for (const row of data || []) {
      const reasons = [];
      if (imageHash && row.image_hash && row.image_hash === imageHash) {
        reasons.push("image");
      }
      if (code && row.receipt_number && normalizeCode(row.receipt_number) === code) {
        reasons.push("receipt_number");
      }
      if (
        merchant &&
        date &&
        Number.isFinite(total) &&
        row.merchant_name &&
        normalizeMerchant(row.merchant_name) === merchant &&
        row.transaction_date === date &&
        Math.abs(Number(row.total_amount) - total) < 0.5
      ) {
        reasons.push("merchant_date_total");
      }
      if (reasons.length) {
        matches.push({
          id: row.id,
          merchant_name: row.merchant_name,
          receipt_number: row.receipt_number,
          transaction_date: row.transaction_date,
          total_amount: Number(row.total_amount),
          transaction_id: row.transaction_id,
          created_at: row.created_at,
          reasons,
        });
      }
    }

    return { available: true, matches: matches.slice(0, 5) };
  } catch {
    return { available: false, matches: [] };
  }
}

export async function findReceiptByClientToken(supabase, userId, clientToken) {
  if (!clientToken) return null;
  const { data, error } = await supabase
    .from("receipt_scans")
    .select("id, transaction_id")
    .eq("user_id", userId)
    .eq("client_token", clientToken)
    .maybeSingle();
  if (error || !data) return null;
  return data;
}

export async function uploadReceiptImage(supabase, userId, buffer) {
  const path = `${userId}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from(RECEIPT_IMAGE_BUCKET).upload(path, buffer, {
    contentType: "image/jpeg",
    cacheControl: "3600",
    upsert: false,
  });
  if (error) {
    const missingBucket =
      error.statusCode === "404" ||
      /bucket/i.test(error.message || "") ||
      /not found/i.test(error.message || "");
    const wrapped = new Error(missingBucket ? "STORAGE_BUCKET_MISSING" : "STORAGE_UPLOAD_FAILED");
    wrapped.code = missingBucket ? "STORAGE_BUCKET_MISSING" : "STORAGE_UPLOAD_FAILED";
    wrapped.status = 503;
    throw wrapped;
  }
  return path;
}

export async function removeReceiptImage(supabase, path) {
  if (!path) return true;
  try {
    const { error } = await supabase.storage.from(RECEIPT_IMAGE_BUCKET).remove([path]);
    return !error;
  } catch {
    return false;
  }
}

export async function createSignedReceiptUrl(supabase, path, expiresIn = 120) {
  if (!path) return null;
  try {
    const { data, error } = await supabase.storage
      .from(RECEIPT_IMAGE_BUCKET)
      .createSignedUrl(path, expiresIn);
    if (error) return null;
    return data?.signedUrl || null;
  } catch {
    return null;
  }
}

export async function getReceiptById(supabase, userId, receiptId) {
  const { data: scan, error } = await supabase
    .from("receipt_scans")
    .select("*")
    .eq("id", receiptId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) {
    if (error.code === "PGRST116") return null;
    throw error;
  }
  if (!scan) return null;
  const { data: items, error: itemsError } = await supabase
    .from("receipt_items")
    .select("id, item_name, quantity, unit_price, total_price, position, created_at")
    .eq("receipt_scan_id", receiptId)
    .order("position", { ascending: true });
  if (itemsError) throw itemsError;
  return { scan, items: items || [] };
}
