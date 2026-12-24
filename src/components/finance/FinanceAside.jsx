"use client";

import { useMemo } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  Lock,
  Wallet,
} from "lucide-react";
import AppIconTile from "@/components/shared/AppIconTile";
import SpendingDonut from "./SpendingDonut";
import { useFinance } from "@/features/finance/finance-context";
import {
  getMonthTransactions,
  getSpendingByCategory,
  selectUpcomingBills,
  summarizeCashflow,
} from "@/features/finance/finance-selectors";
import { BILL_TONE_CLASS, resolveBillType } from "@/features/finance/finance-data";
import { formatNumber, formatRupiah } from "@/lib/utils/currency";
import { formatDateShort, formatMonthKey, getDueMeta, parseDateKey } from "@/lib/utils/date";

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export default function FinanceAside({ selectedMonth, onOpenCalendar, onGoTab }) {
  const finance = useFinance();
  const { transactions, todayKey } = finance;

  const cashflow = useMemo(
    () => summarizeCashflow(getMonthTransactions(transactions, selectedMonth)),
    [transactions, selectedMonth]
  );
  const spending = useMemo(
    () => getSpendingByCategory(transactions, selectedMonth),
    [transactions, selectedMonth]
  );
  const upcoming = useMemo(
    () => selectUpcomingBills(finance, { todayKey, limit: 3 }),
    [finance, todayKey]
  );

  const monthLabel = formatMonthKey(selectedMonth, { long: true });

  return (
    <aside className="finance-aside" aria-label="Panel informasi keuangan">
      <section className="aside-card surface-card" aria-labelledby="aside-cashflow-title">
        <div className="aside-card__head">
          <div>
            <h2 id="aside-cashflow-title">Ringkasan bulan ini</h2>
            <p>{monthLabel}</p>
          </div>
        </div>

        <ul className="cashflow-mini">
          <li>
            <span className="cashflow-mini__icon cashflow-mini__icon--green">
              <ArrowDownLeft aria-hidden="true" />
            </span>
            <div>
              <small>Pemasukan</small>
              <strong className="tabular">{formatRupiah(cashflow.income)}</strong>
            </div>
          </li>
          <li>
            <span className="cashflow-mini__icon cashflow-mini__icon--orange">
              <ArrowUpRight aria-hidden="true" />
            </span>
            <div>
              <small>Pengeluaran</small>
              <strong className="tabular">{formatRupiah(cashflow.expense)}</strong>
            </div>
          </li>
          <li className="cashflow-mini__net">
            <span className="cashflow-mini__icon cashflow-mini__icon--navy">
              <Wallet aria-hidden="true" />
            </span>
            <div>
              <small>Selisih bersih</small>
              <strong className={`tabular${cashflow.net < 0 ? " is-negative" : ""}`}>
                {formatRupiah(cashflow.net)}
              </strong>
            </div>
          </li>
        </ul>

        <button type="button" className="text-link aside-card__link" onClick={() => onGoTab("reports")}>
          Lihat laporan lengkap
          <ChevronRight aria-hidden="true" />
        </button>
      </section>

      <section className="aside-card surface-card" aria-labelledby="aside-spending-title">
        <div className="aside-card__head">
          <div>
            <h2 id="aside-spending-title">Ke mana uangmu pergi?</h2>
            <p>Pengeluaran {monthLabel}</p>
          </div>
        </div>
        <SpendingDonut rows={spending.rows} total={spending.total} />
      </section>

      <section className="aside-card surface-card" aria-labelledby="aside-upcoming-title">
        <div className="aside-card__head">
          <div>
            <h2 id="aside-upcoming-title">Jatuh tempo terdekat</h2>
            <p>Tagihan yang belum lunas</p>
          </div>
          <button
            type="button"
            className="icon-btn icon-btn--surface"
            onClick={onOpenCalendar}
            aria-label="Buka kalender jatuh tempo"
            title="Kalender jatuh tempo"
          >
            <CalendarDays aria-hidden="true" />
          </button>
        </div>

        {upcoming.length > 0 ? (
          <ul className="upcoming-list">
            {upcoming.map((bill) => {
              const type = resolveBillType(bill.typeId);
              const due = getDueMeta(bill.dueDate, todayKey, bill.paid);
              const date = parseDateKey(bill.dueDate);
              return (
                <li key={bill.id}>
                  <button
                    type="button"
                    className="upcoming-row"
                    onClick={() => onGoTab("bills")}
                    aria-label={`${bill.name}, ${formatRupiah(bill.amount)}, ${due.label}. Lihat semua tagihan.`}
                  >
                    <span
                      className={`due-date due-date--${bill.tone}`}
                      aria-hidden="true"
                    >
                      <strong className="tabular">{date.getDate()}</strong>
                      <small>{MONTHS_SHORT[date.getMonth()]}</small>
                    </span>
                    <span className="upcoming-row__copy">
                      <strong>{bill.name}</strong>
                      <small>
                        {bill.category || type.label} · {due.label}
                      </small>
                    </span>
                    <span className="upcoming-row__amount tabular">
                      <strong>{formatRupiah(bill.amount)}</strong>
                      <span className={`upcoming-row__dot ${BILL_TONE_CLASS[bill.tone] || ""}`} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="aside-empty">Semua tagihan sudah lunas. Santai dulu.</p>
        )}

        <button type="button" className="btn btn--soft btn--sm btn--block aside-card__action" onClick={onOpenCalendar}>
          <CalendarDays aria-hidden="true" />
          Buka jadwal tagihan
        </button>
      </section>

      <p className="finance-aside__privacy">
        <Lock aria-hidden="true" />
        <span>
          Mode demo lokal: data keuangan tersimpan di perangkat ini dan belum disinkronkan ke akun.
        </span>
      </p>
    </aside>
  );
}
