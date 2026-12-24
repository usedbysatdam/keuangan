"use client";

import { useMemo, useState } from "react";
import { Pencil, PiggyBank, Target, TriangleAlert } from "lucide-react";
import AppIconTile from "@/components/shared/AppIconTile";
import EmptyState from "@/components/shared/EmptyState";
import BudgetModal from "./BudgetModal";
import { useFinance } from "@/features/finance/finance-context";
import { getBudgetRows, summarizeBudgets } from "@/features/finance/finance-selectors";
import { formatMonthKey } from "@/lib/utils/date";
import { clampPercent, formatRupiah } from "@/lib/utils/currency";

export default function BudgetsPanel({ monthKey }) {
  const { budgets, transactions } = useFinance();
  const [editing, setEditing] = useState(null);

  const rows = useMemo(
    () => getBudgetRows(budgets, transactions, monthKey),
    [budgets, transactions, monthKey]
  );
  const summary = useMemo(() => summarizeBudgets(rows), [rows]);
  const monthLabel = formatMonthKey(monthKey, { long: true });
  const remainingLabel = summary.remaining >= 0 ? "Sisa anggaran" : "Melebihi anggaran";

  return (
    <div className="finance-panel">
      <section className="budget-hero surface-card" aria-label="Ringkasan anggaran bulan ini">
        <div className="budget-hero__top">
          <div className="budget-hero__copy">
            <p className="eyebrow">Anggaran {monthLabel}</p>
            <h2>Atur ritme belanjamu.</h2>
            <p className="budget-hero__desc">
              {summary.overCount > 0
                ? `${summary.overCount} kategori sudah melewati batas. Geser anggaran atau tahan belanja dulu.`
                : "Semua kategori masih terkendali. Pertahankan sampai akhir bulan."}
            </p>
          </div>
          <span className="budget-hero__icon" aria-hidden="true">
            <Target />
          </span>
        </div>

        <div className="budget-hero__numbers">
          <div>
            <span>Terpakai</span>
            <strong className="tabular">{formatRupiah(summary.spent)}</strong>
            <small>dari {formatRupiah(summary.total)}</small>
          </div>
          <div className="budget-hero__remaining">
            <span>{remainingLabel}</span>
            <strong className={`tabular${summary.remaining < 0 ? " is-negative" : ""}`}>
              {formatRupiah(Math.abs(summary.remaining))}
            </strong>
            <small>{summary.percent}% terpakai</small>
          </div>
        </div>

        <div
          className="budget-hero__track"
          role="progressbar"
          aria-label="Total anggaran terpakai"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={clampPercent(summary.percent)}
        >
          <span
            className={summary.percent > 100 ? "is-over" : summary.percent >= 85 ? "is-warn" : ""}
            style={{ width: `${clampPercent(summary.percent)}%` }}
          />
        </div>
      </section>

      {rows.length > 0 ? (
        <section aria-labelledby="budget-list-heading">
          <div className="section-heading budget-list__heading">
            <div>
              <h2 id="budget-list-heading">Anggaran per kategori</h2>
              <p>Dihitung otomatis dari transaksi pengeluaran bulan ini.</p>
            </div>
          </div>

          <div className="budget-list surface-card">
            {rows.map((row) => (
              <div className="budget-row" key={row.categoryId}>
                <div className="budget-row__head">
                  <AppIconTile icon={row.icon} variant={row.tile} size="sm" />
                  <div className="budget-row__info">
                    <strong>{row.label}</strong>
                    <small className="tabular">
                      {formatRupiah(row.spent)} <span>dari {formatRupiah(row.amount)}</span>
                    </small>
                  </div>
                  <span
                    className={`pill ${
                      row.over ? "pill--danger" : row.percent >= 85 ? "pill--warning" : "pill--muted"
                    } tabular`}
                  >
                    {row.over ? <TriangleAlert aria-hidden="true" /> : null}
                    {row.percent}%
                  </span>
                  <button
                    type="button"
                    className="icon-btn icon-btn--surface budget-row__edit"
                    onClick={() => setEditing(row)}
                    aria-label={`Ubah anggaran ${row.label}`}
                    title="Ubah anggaran"
                  >
                    <Pencil aria-hidden="true" />
                  </button>
                </div>
                <div
                  className="budget-row__bar"
                  role="progressbar"
                  aria-label={`Pemakaian anggaran ${row.label}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={clampPercent(row.percent)}
                >
                  <span
                    className={`budget-row__fill budget-row__fill--${row.tone}${
                      row.over ? " is-over" : row.percent >= 85 ? " is-warn" : ""
                    }`}
                    style={{ width: `${clampPercent(row.percent)}%` }}
                  />
                </div>
                <p className="budget-row__note">
                  {row.over
                    ? `Lebih ${formatRupiah(Math.abs(row.remaining))} dari anggaran`
                    : row.remaining === 0
                      ? "Anggaran terpakai pas"
                      : `Sisa ${formatRupiah(row.remaining)}`}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <div className="surface-card">
          <EmptyState
            icon={PiggyBank}
            title="Belum ada anggaran"
            description="Tambahkan batas anggaran lewat transaksi pertama atau muat ulang data demo."
          />
        </div>
      )}

      <BudgetModal open={Boolean(editing)} onClose={() => setEditing(null)} budget={editing} />
    </div>
  );
}
