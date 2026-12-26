/**
 * GET    /api/finance/receipts/[id]/image  -> short-lived signed URL
 * DELETE /api/finance/receipts/[id]/image  -> remove stored receipt image
 * Only the owning authenticated user can access or delete the image.
 */

import { getAuthenticatedUser } from "@/lib/utils/supabase-server";
import {
  createSignedReceiptUrl,
  getReceiptById,
  removeReceiptImage,
} from "@/features/finance/receipt-scanner/services/receipt-repository";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function jsonError(status, code, message) {
  return Response.json({ error: code, message }, { status, headers: NO_STORE_HEADERS });
}

async function resolveAuth(request) {
  try {
    return await getAuthenticatedUser(request);
  } catch {
    return null;
  }
}

export async function GET(request, { params }) {
  const auth = await resolveAuth(request);
  if (!auth?.user || !auth.supabase) {
    return jsonError(401, "AUTH_REQUIRED", "Silakan masuk untuk melihat gambar struk.");
  }

  const { id } = await params;
  if (!UUID_RE.test(String(id || ""))) {
    return jsonError(400, "INVALID_RECEIPT_ID", "ID struk tidak valid.");
  }

  let record;
  try {
    record = await getReceiptById(auth.supabase, auth.user.id, id);
  } catch {
    return jsonError(503, "DB_NOT_READY", "Penyimpanan struk belum siap.");
  }
  if (!record) {
    return jsonError(404, "RECEIPT_NOT_FOUND", "Struk tidak ditemukan.");
  }
  if (!record.scan.image_path) {
    return jsonError(404, "IMAGE_NOT_FOUND", "Gambar struk sudah dihapus.");
  }

  const signedUrl = await createSignedReceiptUrl(auth.supabase, record.scan.image_path, 120);
  if (!signedUrl) {
    return jsonError(404, "IMAGE_NOT_FOUND", "Gambar struk tidak tersedia.");
  }

  return Response.json(
    { ok: true, url: signedUrl, expires_in: 120 },
    { headers: NO_STORE_HEADERS }
  );
}

export async function DELETE(request, { params }) {
  const auth = await resolveAuth(request);
  if (!auth?.user || !auth.supabase) {
    return jsonError(401, "AUTH_REQUIRED", "Silakan masuk untuk menghapus gambar struk.");
  }

  const { id } = await params;
  if (!UUID_RE.test(String(id || ""))) {
    return jsonError(400, "INVALID_RECEIPT_ID", "ID struk tidak valid.");
  }

  let record;
  try {
    record = await getReceiptById(auth.supabase, auth.user.id, id);
  } catch {
    return jsonError(503, "DB_NOT_READY", "Penyimpanan struk belum siap.");
  }
  if (!record) {
    return jsonError(404, "RECEIPT_NOT_FOUND", "Struk tidak ditemukan.");
  }

  const imagePath = record.scan.image_path;
  if (imagePath) {
    const removed = await removeReceiptImage(auth.supabase, imagePath);
    if (!removed) {
      return jsonError(502, "DELETE_FAILED", "Gambar struk gagal dihapus. Coba lagi.");
    }
  }

  const { error: updateError } = await auth.supabase
    .from("receipt_scans")
    .update({ image_path: null, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", auth.user.id);
  if (updateError) {
    // The object is already gone; a stale image_path only yields 404 on read.
    return Response.json(
      { ok: true, image_deleted: Boolean(imagePath), path_cleared: false },
      { headers: NO_STORE_HEADERS }
    );
  }

  return Response.json(
    { ok: true, image_deleted: Boolean(imagePath), path_cleared: true },
    { headers: NO_STORE_HEADERS }
  );
}
