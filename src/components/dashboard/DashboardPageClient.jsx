"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Flame,
  Gift,
  ListChecks,
  Plus,
  ReceiptText,
  WalletCards,
  Zap,
} from "lucide-react";
import AppIconTile from "@/components/shared/AppIconTile";
import { useFinance } from "@/features/finance/finance-context";
import {
  selectBills,
  selectTransactions,
  selectUpcomingBills,
  summarizeBills,
  summarizeCashflow,
} from "@/features/finance/finance-selectors";
import { resolveBillType } from "@/features/finance/finance-data";
import { DEMO_USER, getLevelProgress } from "@/features/gamification/demo-user";
import { formatNumber, formatRupiah } from "@/lib/utils/currency";
import {
  formatFullDate,
  formatMonthKey,
  getDueMeta,
  getMonthKey,
  parseDateKey,
} from "@/lib/utils/date";

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

const NEXT_MODULES = [
  {
    href: "/learning",
    title: "Belajar terarah",
    description: "Jalur terkurasi, kuis, dan target mingguan.",
    icon: "book-open",
    tile: "soft-blue",
    badge: "Aktif",
    active: true,
  },
  {
    href: "/productivity",
    title: "Tugas & jadwal",
    description: "To-do harian dan pengingat deadline kuliah.",
    icon: "receipt-text",
    tile: "soft-teal",
    badge: "Segera",
  },
  {
    href: "/rewards",
    title: "Hadiah & XP",
    description: "Streak, pencapaian, dan hadiah untuk kebiasaan sehat.",
    icon: "gift",
    tile: "soft-orange",
    badge: "Segera",
  },
];

export default function DashboardPageClient() {
  const finance = useFinance();
  const { todayKey, transactions, bills } = finance;
  const user = DEMO_USER;
  const progress = getLevelProgress(user);
  const monthKey = getMonthKey(todayKey);
  const monthLabel = formatMonthKey(monthKey, { long: true });

  const monthView = useMemo(
    () => ({ mode: "month", period: monthKey, weekRange: null }),
    [monthKey]
  );

  const billSummary = useMemo(
    () => summarizeBills(selectBills(finance, monthView, { status: "all", sort: "due-asc" })),
    [finance, monthView]
  );

  const upcoming = useMemo(
    () => selectUpcomingBills(finance, { todayKey, limit: 3 }),
    [finance, todayKey]
  );

  const cashflow = useMemo(
    () => summarizeCashflow(selectTransactions(finance, monthView)),
    [finance, monthView]
  );

  const totalBills = bills.length;
  const totalTransactions = transactions.length;

  return (
    <div className="dash-page">
      <header className="dash-hero">
        <div className="dash-hero__copy">
          <p className="eyebrow">Dasbor · {formatFullDate(todayKey)}</p>
          <h1>
            Halo, {user.shortName}. <span>Mau bereskan apa hari ini?</span>
          </h1>
          <p className="dash-hero__desc">
            Tagihan dan arus kasmu sudah tercatat. Modul belajar sudah aktif; tugas dan
            hadiah menyusul di tahap berikutnya.
          </p>
        </div>
        <div className="dash-hero__actions">
          <Link href="/finance" className="btn btn--primary">
            <WalletCards aria-hidden="true" />
            Kelola keuangan
          </Link>
          <Link href="/finance" className="btn btn--ghost" aria-label="Langsung ke tagihan">
            <ReceiptText aria-hidden="true" />
            Lihat tagihan
          </Link>
        </div>
      </header>

      <div className="dash-grid">
        <section
          className="dash-card dash-card--finance surface-card"
          aria-labelledby="dash-finance-title"
        >
          <div className="dash-card__head">
            <div>
              <p className="dash-card__kicker">Keuangan · {monthLabel}</p>
              <h2 id="dash-finance-title">Sisa tagihan bulan ini</h2>
            </div>
            <Link href="/finance" className="dash-card__link">
              Buka keuangan
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </div>

          <div className="dash-finance__amount-row">
            <p className="dash-finance__amount tabular">{formatRupiah(billSummary.remaining)}</p>
            <span className="summary-card__badge">
              <span className="summary-card__badge-dot" aria-hidden="true" />
              {billSummary.percentPaid}% lunas
            </span>
          </div>

          <div
            className="dash-progress"
            role="progressbar"
            aria-label="Persentase tagihan lunas bulan ini"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={billSummary.percentPaid}
          >
            <span
              style={{
                width: `${Math.max(billSummary.percentPaid, billSummary.remaining > 0 ? 2 : 0)}%`,
              }}
            />
          </div>

          <dl className="dash-finance__stats">
            <div>
              <dt>Total tagihan</dt>
              <dd className="tabular">{formatRupiah(billSummary.total)}</dd>
            </div>
            <div>
              <dt>Sudah lunas</dt>
              <dd className="tabular">{formatRupiah(billSummary.paid)}</dd>
            </div>
            <div>
              <dt>Belum lunas</dt>
              <dd className="tabular">{billSummary.unpaidCount} tagihan</dd>
            </div>
          </dl>

          <div className="dash-upcoming">
            <div className="dash-upcoming__head">
              <h3>Jatuh tempo terdekat</h3>
              <span>{upcoming.length > 0 ? `${upcoming.length} tagihan` : "Semua beres"}</span>
            </div>
            {upcoming.length > 0 ? (
              <ul className="dash-upcoming__list">
                {upcoming.map((bill) => {
                  const type = resolveBillType(bill.typeId);
                  const due = getDueMeta(bill.dueDate, todayKey, bill.paid);
                  const date = parseDateKey(bill.dueDate);
                  return (
                    <li key={bill.id}>
                      <Link
                        href="/finance"
                        className="dash-bill-row"
                        aria-label={`${bill.name}, ${formatRupiah(bill.amount)}, ${due.label}. Buka halaman keuangan.`}
                      >
                        <AppIconTile
                          icon={bill.icon || type.icon}
                          variant={bill.iconVariant || type.iconVariant}
                          size="sm"
                        />
                        <span className="dash-bill-row__copy">
                          <strong>{bill.name}</strong>
                          <small>
                            {bill.category || type.label} · {date.getDate()}{" "}
                            {MONTHS_SHORT[date.getMonth()]}
                          </small>
                        </span>
                        <span className="dash-bill-row__right">
                          <strong className="tabular">{formatRupiah(bill.amount)}</strong>
                          <small className={due.overdue ? "is-overdue" : ""}>{due.label}</small>
                        </span>
                        <ChevronRight className="dash-bill-row__chevron" aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="dash-upcoming__empty">
                Tidak ada tagihan yang menunggu. Tagihan baru bisa ditambahkan dari halaman
                keuangan.
              </p>
            )}
          </div>
        </section>

        <section className="dash-card dash-card--cash surface-card" aria-labelledby="dash-cash-title">
          <div className="dash-card__head">
            <div>
              <p className="dash-card__kicker">Arus kas · {monthLabel}</p>
              <h2 id="dash-cash-title">Uang masuk & keluar</h2>
            </div>
            <Link href="/finance" className="dash-card__link" aria-label="Buka laporan keuangan">
              Laporan
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </div>

          <div className="dash-cash__net">
            <span>Selisih bersih</span>
            <strong className={`tabular${cashflow.net < 0 ? " is-negative" : ""}`}>
              {formatRupiah(cashflow.net)}
            </strong>
            <small>
              {cashflow.income > 0
                ? `${Math.round((cashflow.net / cashflow.income) * 100)}% dari pemasukan tersisa`
                : "Belum ada pemasukan tercatat bulan ini"}
            </small>
          </div>

          <ul className="dash-cash__rows">
            <li>
              <span className="dash-cash__icon dash-cash__icon--green">
                <ArrowDownLeft aria-hidden="true" />
              </span>
              <span>Pemasukan</span>
              <strong className="tabular">{formatRupiah(cashflow.income)}</strong>
            </li>
            <li>
              <span className="dash-cash__icon dash-cash__icon--orange">
                <ArrowUpRight aria-hidden="true" />
              </span>
              <span>Pengeluaran</span>
              <strong className="tabular">{formatRupiah(cashflow.expense)}</strong>
            </li>
          </ul>

          <Link href="/finance" className="dash-cash__cta">
            <Plus aria-hidden="true" />
            Catat transaksi baru
          </Link>
        </section>

        <section className="dash-card dash-card--level dash-level" aria-labelledby="dash-level-title">
          <div className="dash-level__top">
            <div>
              <p className="dash-level__kicker">Profil demo · Level {user.level}</p>
              <h2 id="dash-level-title">{user.levelTitle}</h2>
            </div>
            <span className="dash-level__xp tabular">
              <Zap aria-hidden="true" />
              {formatNumber(user.xp)} XP
            </span>
          </div>

          <div className="dash-level__track" aria-hidden="true">
            <span style={{ width: `${progress.percent}%` }} />
          </div>
          <p className="dash-level__meta">
            {progress.remaining} XP lagi ke Level {user.level + 1}
          </p>

          <div className="dash-level__foot">
            <span className="dash-level__streak">
              <Flame aria-hidden="true" />
              {user.streak} hari beruntun
            </span>
            <Link href="/rewards" className="dash-level__link">
              Rencana hadiah
              <ArrowRight aria-hidden="true" />
            </Link>
          </div>
          <p className="dash-level__note">
            XP dan streak masih berasal dari profil demo. Sinkronisasi akun hadir bersama fase
            gamifikasi.
          </p>
        </section>

        <section className="dash-card dash-card--modules surface-card" aria-labelledby="dash-modules-title">
          <div className="dash-card__head">
            <div>
              <p className="dash-card__kicker">Status modul</p>
              <h2 id="dash-modules-title">Belajar aktif, modul lain menyusul</h2>
            </div>
            <span className="pill pill--muted">
              <ListChecks aria-hidden="true" />
              Modul
            </span>
          </div>

          <ul className="dash-modules">
            {NEXT_MODULES.map((module) => (
              <li key={module.href}>
                <Link href={module.href} className="dash-module">
                  <AppIconTile icon={module.icon} variant={module.tile} size="md" />
                  <span className="dash-module__copy">
                    <strong>{module.title}</strong>
                    <small>{module.description}</small>
                  </span>
                  <span
                    className={`dash-module__badge${
                      module.active ? " is-active" : ""
                    }`}
                  >
                    {module.badge}
                  </span>
                  <ChevronRight className="dash-module__chevron" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>

          <p className="dash-modules__note">
            {totalBills} tagihan dan {totalTransactions} transaksi tersimpan di perangkat ini.
            Detail rencana tiap modul bisa dibuka dari daftar di atas.
          </p>
        </section>
      </div>
    </div>
  );
}
