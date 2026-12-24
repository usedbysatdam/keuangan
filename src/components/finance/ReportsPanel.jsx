"use client";

import { useMemo } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChartColumn,
  Lightbulb,
  PieChart,
  Wallet,
} from "lucide-react";
import AppIconTile from "@/components/shared/AppIconTile";
import EmptyState from "@/components/shared/EmptyState";
import { useFinance } from "@/features/finance/finance-context";
import {
  getMonthTransactions,
  getSpendingByCategory,
  getWeeklyCashflow,
  summarizeCashflow,
} from "@/features/finance/finance-selectors";
import { formatMonthKey } from "@/lib/utils/date";
import { formatNumber, formatRupiah } from "@/lib/utils/currency";

export default function ReportsPanel({ monthKey }) {
  const { transactions } = useFinance();

  const report = useMemo(() => {
    const monthTransactions = getMonthTransactions(transactions, monthKey);
    const cashflow = summarizeCashflow(monthTransactions);
    const spending = getSpendingByCategory(transactions, monthKey);
    const weekly = getWeeklyCashflow(transactions, monthKey);
    const savingsRate =
      cashflow.income > 0 ? Math.round((cashflow.net / cashflow.income) * 100) : 0;
    const topCategory = spending.rows[0] || null;
    return { cashflow, spending, weekly, savingsRate, topCategory };
  }, [transactions, monthKey]);

  const { cashflow, spending, weekly, savingsRate, topCategory } = report;
  const monthLabel = formatMonthKey(monthKey, { long: true });
  const hasCashflow = cashflow.income > 0 || cashflow.expense > 0;

  const cashChartLabel = weekly
    .map(
      (week) =>
        `${week.label}: pemasukan ${formatRupiah(week.income)}, pengeluaran ${formatRupiah(
          week.expense
        )}`
    )
    .join(". ");

  let insight =
    "Belum ada cukup data bulan ini. Catat pemasukan dan pengeluaran agar laporan lebih bermakna.";
  if (hasCashflow && cashflow.income === 0) {
    insight = "Belum ada pemasukan tercatat bulan ini. Pengeluaran tetap terpantau di grafik.";
  } else if (cashflow.net < 0) {
    insight = `Pengeluaran melebihi pemasukan sebesar ${formatRupiah(
      Math.abs(cashflow.net)
    )}. Prioritaskan kebutuhan dan tinjau langganan kecil.`;
  } else if (savingsRate >= 20) {
    insight = `Kamu menyisihkan ${savingsRate}% dari pemasukan bulan ini. Pertahankan ritme ini.`;
  } else if (hasCashflow) {
    insight = `Rasio tabungan bulan ini ${savingsRate}%. Sisihkan sedikit lagi sebelum bulan berganti.`;
  }

  return (
    <div className="finance-panel">
      <div className="report-stats" aria-label={`Ringkasan keuangan ${monthLabel}`}>
        <div className="report-stat surface-card">
          <span className="report-stat__icon report-stat__icon--green">
            <ArrowDownLeft aria-hidden="true" />
          </span>
          <p>Pemasukan</p>
          <strong className="tabular">{formatRupiah(cashflow.income)}</strong>
          <small>{monthLabel}</small>
        </div>
        <div className="report-stat surface-card">
          <span className="report-stat__icon report-stat__icon--orange">
            <ArrowUpRight aria-hidden="true" />
          </span>
          <p>Pengeluaran</p>
          <strong className="tabular">{formatRupiah(cashflow.expense)}</strong>
          <small>{monthLabel}</small>
        </div>
        <div className="report-stat surface-card">
          <span
            className={`report-stat__icon ${
              cashflow.net >= 0 ? "report-stat__icon--blue" : "report-stat__icon--red"
            }`}
          >
            <Wallet aria-hidden="true" />
          </span>
          <p>Selisih bersih</p>
          <strong className={`tabular${cashflow.net < 0 ? " is-negative" : ""}`}>
            {formatRupiah(cashflow.net)}
          </strong>
          <small>{cashflow.income > 0 ? `${savingsRate}% rasio tabungan` : "Belum ada pemasukan"}</small>
        </div>
      </div>

      <section className="report-card surface-card" aria-labelledby="cashflow-heading">
        <div className="report-card__head">
          <div>
            <h2 id="cashflow-heading">Arus kas mingguan</h2>
            <p>Perbandingan pemasukan dan pengeluaran sepanjang {monthLabel}.</p>
          </div>
          <div className="chart-legend" aria-hidden="true">
            <span>
              <i className="chart-dot chart-dot--income" /> Masuk
            </span>
            <span>
              <i className="chart-dot chart-dot--expense" /> Keluar
            </span>
          </div>
        </div>

        {hasCashflow ? (
          <div className="cash-chart" role="img" aria-label={cashChartLabel}>
            {weekly.map((week) => (
              <div className="cash-chart__group" key={week.label}>
                <div className="cash-chart__plot">
                  <div
                    className="cash-chart__bar cash-chart__bar--income"
                    style={{ height: `${week.income > 0 ? Math.max(week.incomeHeight, 4) : 0}%` }}
                    title={`${week.label} · Pemasukan ${formatRupiah(week.income)}`}
                  />
                  <div
                    className="cash-chart__bar cash-chart__bar--expense"
                    style={{ height: `${week.expense > 0 ? Math.max(week.expenseHeight, 4) : 0}%` }}
                    title={`${week.label} · Pengeluaran ${formatRupiah(week.expense)}`}
                  />
                </div>
                <div className="cash-chart__meta">
                  <span>{week.label}</span>
                  <small className="tabular">{formatNumber(week.expense)}</small>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={ChartColumn}
            title="Grafik belum tersedia"
            description="Transaksi bulan ini akan otomatis membentuk grafik arus kas mingguan."
            compact
          />
        )}
      </section>

      <section className="report-card surface-card" aria-labelledby="category-spending-heading">
        <div className="report-card__head">
          <div>
            <h2 id="category-spending-heading">Pengeluaran per kategori</h2>
            <p>Ke mana uangmu pergi bulan ini.</p>
          </div>
          <span className="report-card__total tabular">{formatRupiah(spending.total)}</span>
        </div>

        {spending.rows.length > 0 ? (
          <ul className="category-bars">
            {spending.rows.map((row) => (
              <li className="category-bar" key={row.categoryId}>
                <div className="category-bar__top">
                  <AppIconTile icon={row.icon} variant={row.tile} size="sm" />
                  <div className="category-bar__info">
                    <strong>{row.label}</strong>
                    <small>{row.percent}% dari pengeluaran</small>
                  </div>
                  <span className="category-bar__amount tabular">{formatRupiah(row.amount)}</span>
                </div>
                <div className="category-bar__track" aria-hidden="true">
                  <span
                    className={`category-bar__fill category-bar__fill--${row.tone}`}
                    style={{ width: `${Math.max(row.percent, 3)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={PieChart}
            title="Belum ada pengeluaran"
            description="Catat pengeluaran pertamamu untuk melihat pembagian per kategori."
            compact
          />
        )}
      </section>

      <aside className="report-insight" aria-label="Wawasan keuangan">
        <span className="report-insight__icon" aria-hidden="true">
          <Lightbulb />
        </span>
        <div>
          <p className="report-insight__title">Wawasan bulan ini</p>
          <p className="report-insight__text">{insight}</p>
          {topCategory ? (
            <p className="report-insight__meta">
              Kategori terbesar: <strong>{topCategory.label}</strong> ({topCategory.percent}% dari
              pengeluaran)
            </p>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
