"use client";

import { AlertTriangle, Check, Loader2, RefreshCw } from "lucide-react";

export const SCAN_STEPS = [
  { id: "uploading", label: "Mengunggah gambar struk" },
  { id: "reading", label: "Membaca teks struk (OCR)" },
  { id: "extracting", label: "Mengambil detail transaksi" },
  { id: "checking", label: "Memeriksa total & kemungkinan duplikat" },
  { id: "preparing", label: "Menyiapkan hasil untuk diperiksa" },
];

export default function ReceiptProcessing({
  imageUrl,
  currentStep,
  completedSteps = [],
  error,
  onRetry,
  onReplace,
}) {
  const currentIndex = SCAN_STEPS.findIndex((step) => step.id === currentStep);
  const current = SCAN_STEPS[Math.max(0, currentIndex)] || SCAN_STEPS[0];

  if (error) {
    return (
      <div className="receipt-processing">
        <div className="receipt-error-card" role="alert">
          <span className="receipt-error-card__icon">
            <AlertTriangle aria-hidden="true" />
          </span>
          <h3>Struk belum berhasil diproses</h3>
          <p>{error.message || "Terjadi kendala saat memproses struk. Coba lagi."}</p>
        </div>
        <div className="receipt-error-actions">
          <button type="button" className="btn btn--primary" onClick={onRetry}>
            <RefreshCw aria-hidden="true" />
            Coba Lagi
          </button>
          <button type="button" className="btn btn--ghost" onClick={onReplace}>
            Ganti Gambar
          </button>
        </div>
        <p className="receipt-processing__tip">
          Tips: ambil foto dari atas dengan pencahayaan cukup dan seluruh struk terlihat.
        </p>
      </div>
    );
  }

  return (
    <div className="receipt-processing">
      <div className="receipt-scan-stage">
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={imageUrl} alt="Gambar struk yang sedang dipindai" />
        ) : null}
        <div className="receipt-scan-stage__overlay" aria-hidden="true">
          <span className="receipt-scan-stage__line" />
        </div>
        <span className="receipt-scan-stage__label">
          <Loader2 className="receipt-spin" aria-hidden="true" />
          {current.label}
        </span>
      </div>

      <ol className="receipt-steps" aria-label="Tahapan pemindaian struk">
        {SCAN_STEPS.map((step, index) => {
          const done = completedSteps.includes(step.id) || (currentIndex > index && Boolean(currentStep));
          const active = step.id === currentStep && !done;
          return (
            <li
              key={step.id}
              className={`receipt-step${done ? " is-done" : ""}${active ? " is-active" : ""}`}
              aria-current={active ? "step" : undefined}
            >
              <span className="receipt-step__icon" aria-hidden="true">
                {done ? <Check /> : active ? <Loader2 className="receipt-spin" /> : <span />}
              </span>
              <span className="receipt-step__label">{step.label}</span>
            </li>
          );
        })}
      </ol>

      <p className="receipt-processing__tip">Proses OCR bisa memakan waktu beberapa detik.</p>
    </div>
  );
}
