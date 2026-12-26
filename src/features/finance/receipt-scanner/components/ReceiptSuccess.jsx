"use client";

import { useState } from "react";
import {
  ArrowRight,
  Check,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useToast } from "@/components/shared/Toast";
import { formatRupiah } from "@/lib/utils/currency";

export default function ReceiptSuccess({ saved, onViewTransaction, onScanAnother, onClose }) {
  const { toast } = useToast();
  const [deleting, setDeleting] = useState(false);
  const [imageDeleted, setImageDeleted] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const transaction = saved?.transaction || {};
  const receipt = saved?.receipt || {};
  const merchant = transaction.name || receipt.merchant || "Struk";
  const amount = Number(transaction.amount ?? receipt.total) || 0;
  const scanId = saved?.receipt_scan_id || receipt.id;
  const hasStoredImage = Boolean(saved?.image_stored) && !imageDeleted;

  const handleDeleteImage = async () => {
    if (!scanId || deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const response = await fetch(`/api/finance/receipts/${encodeURIComponent(scanId)}/image`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        setDeleteError(payload?.message || "Gambar struk gagal dihapus. Coba lagi.");
        return;
      }
      setImageDeleted(true);
      toast({
        title: "Gambar struk dihapus",
        description: "Foto struk sudah tidak disimpan di penyimpanan privat.",
        tone: "default",
      });
    } catch {
      setDeleteError("Tidak dapat menghubungi server. Coba lagi.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="receipt-success">
      <div className="receipt-success__hero">
        <span className="receipt-success__check" aria-hidden="true">
          <Check />
        </span>
        <h3>Pengeluaran tersimpan</h3>
        <p>
          {merchant} · <strong className="tabular">{formatRupiah(amount)}</strong>
        </p>
      </div>

      <dl className="receipt-success__details">
        <div>
          <dt>Tanggal</dt>
          <dd>{transaction.date || receipt.transaction_date || "-"}</dd>
        </div>
        <div>
          <dt>Kategori</dt>
          <dd>{transaction.categoryLabel || receipt.category || "Lainnya"}</dd>
        </div>
        <div>
          <dt>Metode</dt>
          <dd>{receipt.payment_method || transaction.paymentMethod || "-"}</dd>
        </div>
        <div>
          <dt>Nomor struk</dt>
          <dd>{receipt.receipt_number || transaction.receiptNumber || "-"}</dd>
        </div>
        <div>
          <dt>ID transaksi</dt>
          <dd className="tabular receipt-success__id">{transaction.id || saved?.transaction_id}</dd>
        </div>
      </dl>

      {hasStoredImage ? (
        <div className="receipt-success__image">
          <span className="receipt-success__image-icon" aria-hidden="true">
            <ShieldCheck />
          </span>
          <div className="receipt-success__image-copy">
            <strong>Gambar struk disimpan privat</strong>
            <span>Hanya akunmu yang bisa mengakses. Hapus jika tidak diperlukan.</span>
          </div>
          <button
            type="button"
            className="btn btn--soft btn--sm"
            onClick={handleDeleteImage}
            disabled={deleting}
          >
            {deleting ? (
              <Loader2 className="receipt-spin" aria-hidden="true" />
            ) : (
              <Trash2 aria-hidden="true" />
            )}
            {deleting ? "Menghapus..." : "Hapus Gambar"}
          </button>
        </div>
      ) : imageDeleted ? (
        <p className="receipt-success__deleted">
          <ImageIcon aria-hidden="true" />
          Gambar struk sudah dihapus dari penyimpanan privat.
        </p>
      ) : null}

      {deleteError ? (
        <p className="receipt-form__error" role="alert">
          {deleteError}
        </p>
      ) : null}

      <div className="receipt-success__actions">
        <button
          type="button"
          className="btn btn--primary btn--block"
          onClick={() => onViewTransaction?.(transaction)}
        >
          Lihat di Transaksi
          <ArrowRight aria-hidden="true" />
        </button>
        <div className="receipt-success__secondary">
          <button type="button" className="btn btn--soft" onClick={onScanAnother}>
            <RotateCcw aria-hidden="true" />
            Scan Struk Lain
          </button>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
