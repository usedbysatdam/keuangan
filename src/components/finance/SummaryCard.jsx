"use client";

import { Eye, EyeOff, ScanLine } from "lucide-react";
import { formatCommaNumber, formatRupiah } from "@/lib/utils/currency";

export default function SummaryCard({ summary, hidden = false, onToggleHidden, onOpenScan }) {
  return (
    <section className="summary-card" aria-label="Ringkasan tagihan">
      <div className="summary-card__head">
        <div className="summary-card__main">
          <p className="summary-card__label">Sisa tagihan</p>
          <div className="summary-card__amount-row">
            <p
              className="summary-card__amount tabular"
              aria-label={hidden ? "Nominal disembunyikan" : `Sisa tagihan ${formatRupiah(summary.remaining)}`}
              aria-live="polite"
            >
              {hidden ? (
                <span className="summary-card__mask">•••••••</span>
              ) : (
                formatCommaNumber(summary.remaining)
              )}
            </p>
            <span className="summary-card__badge">
              {summary.percentPaid}% lunas
            </span>
          </div>
        </div>
        {onOpenScan ? (
          <button
            type="button"
            className="summary-scan-btn"
            onClick={onOpenScan}
            aria-label="Scan struk belanja"
            title="Scan struk belanja"
          >
            <ScanLine aria-hidden="true" />
            <span>Scan Struk</span>
          </button>
        ) : null}
        <button
          type="button"
          className="icon-btn icon-btn--surface summary-card__eye"
          onClick={onToggleHidden}
          aria-pressed={hidden}
          aria-label={hidden ? "Tampilkan nominal" : "Sembunyikan nominal"}
          title={hidden ? "Tampilkan nominal" : "Sembunyikan nominal"}
        >
          {hidden ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
        </button>
      </div>

      <div className="summary-card__divider" />

      <dl className="summary-card__rows">
        <div>
          <dt>Total</dt>
          <dd className="tabular">{hidden ? "•••••••" : formatCommaNumber(summary.total)}</dd>
        </div>
        <div>
          <dt>Lunas</dt>
          <dd className="tabular">{hidden ? "•••••••" : formatCommaNumber(summary.paid)}</dd>
        </div>
      </dl>
    </section>
  );
}
