"use client";

import { RefreshCw, ScanLine } from "lucide-react";

function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

export default function ReceiptPreview({ selected, onScan, onReplace }) {
  const file = selected?.file;
  return (
    <div className="receipt-preview">
      <div className="receipt-preview__frame">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={selected?.url} alt="Pratinjau foto struk" />
        <span className="receipt-preview__badge">
          <ScanLine aria-hidden="true" />
          Siap dipindai
        </span>
      </div>

      <div className="receipt-preview__meta">
        <strong>{file?.name || "Foto struk"}</strong>
        <span>{formatFileSize(file?.size || 0)}</span>
      </div>

      <div className="receipt-preview__actions">
        <button type="button" className="btn btn--primary btn--block" onClick={onScan}>
          <ScanLine aria-hidden="true" />
          Pindai Struk
        </button>
        <button type="button" className="btn btn--soft" onClick={onReplace}>
          <RefreshCw aria-hidden="true" />
          Ganti Foto
        </button>
      </div>

      <p className="receipt-preview__hint">
        Pastikan teks struk terbaca jelas. Kamu bisa memeriksa dan mengubah semua hasil sebelum
        disimpan.
      </p>
    </div>
  );
}
