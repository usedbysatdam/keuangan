import Link from "next/link";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  FlaskConical,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  WalletCards,
  Zap,
} from "lucide-react";
import AppIconTile from "@/components/shared/AppIconTile";
import { createInitialFinanceState } from "@/features/finance/finance-seed";
import {
  getMonthTransactions,
  summarizeBills,
  summarizeCashflow,
} from "@/features/finance/finance-selectors";
import { formatNumber, formatRupiah } from "@/lib/utils/currency";
import { getDueMeta, getMonthKey, toDateKey } from "@/lib/utils/date";

export const metadata = {
  title: { absolute: "EDUCRAZY — Belajar, atur keuangan, raih reward" },
  description:
    "EDUCRAZY menyatukan keuangan pribadi, belajar, produktivitas, dan gamifikasi untuk pelajar. Modul keuangan dan belajar sudah aktif.",
};

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    key: "finance",
    status: "Aktif",
    statusTone: "success",
    icon: "wallet",
    tile: "white-green",
    title: "Keuangan pribadi",
    text: "Tagihan, anggaran, dan laporan dalam satu halaman.",
    points: ["Tandai lunas sekali ketuk", "Data tersimpan di perangkat"],
    href: "/finance",
    cta: "Buka keuangan",
  },
  {
    key: "learning",
    status: "Aktif",
    statusTone: "success",
    icon: "graduation-cap",
    tile: "soft-blue",
    title: "Belajar terarah",
    text: "Sesi singkat literasi keuangan dan manajemen waktu.",
    points: ["Sesi 10–15 menit", "Kuis & target mingguan"],
    href: "/learning",
    cta: "Buka belajar",
  },
  {
    key: "productivity",
    status: "Segera",
    statusTone: "muted",
    icon: "list-checks",
    tile: "soft-teal",
    title: "Produktivitas",
    text: "Tugas dan jadwal kuliah yang tidak menumpuk.",
    points: ["Prioritas tugas", "Pengingat Telegram"],
    href: "/productivity",
    cta: "Lihat rencana",
  },
  {
    key: "rewards",
    status: "Segera",
    statusTone: "muted",
    icon: "gift",
    tile: "soft-orange",
    title: "Hadiah & XP",
    text: "XP dan streak dari kebiasaan nyata.",
    points: ["XP dari aktivitas", "Koleksi lencana"],
    href: "/rewards",
    cta: "Lihat rencana",
  },
  {
    key: "privacy",
    status: "Rencana",
    statusTone: "muted",
    icon: "shield-check",
    tile: "soft-navy",
    title: "Akun & sinkronisasi",
    text: "Login dan sinkron data antar perangkat.",
    points: ["Data per akun", "Sinkron antar perangkat"],
    href: "/settings",
    cta: "Buka pengaturan",
  },
];

const STEPS = [
  {
    number: "01",
    title: "Catat keuanganmu",
    text: "Tambahkan tagihan dan transaksi. Ringkasan, anggaran, dan laporan langsung ikut berubah.",
    status: "Aktif di demo",
    active: true,
  },
  {
    number: "02",
    title: "Bangun ritme belajar & tugas",
    text: "Sesi belajar singkat dan daftar tugas menjaga fokus tetap terarah.",
    active: false,
  },
  {
    number: "03",
    title: "Kumpulkan XP & hadiah",
    text: "Kebiasaan yang konsisten memberi XP, streak, dan lencana.",
    active: false,
  },
];

export default function MarketingPage() {
  const todayKey = toDateKey(new Date());
  const monthKey = getMonthKey(todayKey);
  const seed = createInitialFinanceState(todayKey);
  const monthBills = seed.bills.filter((bill) => bill.period === monthKey);
  const summary = summarizeBills(monthBills);
  const cashflow = summarizeCashflow(getMonthTransactions(seed.transactions, monthKey));

  const previewBills = ["bill_bpjs", "bill_netflix", "bill_indihome"]
    .map((id) => monthBills.find((bill) => bill.id === id))
    .filter(Boolean);

  return (
    <div className="lp">
      <header className="lp-header">
        <div className="lp-container lp-header__inner">
          <Link href="/" className="logo" aria-label="EDUCRAZY — beranda">
            <span className="logo__mark" aria-hidden="true">
              <GraduationCap strokeWidth={2.4} />
            </span>
            <span className="logo__text">
              EDUCRAZY<em>.</em>
            </span>
          </Link>

          <nav className="lp-nav" aria-label="Navigasi beranda">
            <a href="#keuangan">Keuangan</a>
            <a href="#fitur">Fitur</a>
            <a href="#alur">Alur</a>
          </nav>

          <div className="lp-header__actions">
            <Link href="/dashboard" className="btn btn--primary btn--sm">
              Buka demo
              <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero ------------------------------------------------------- */}
        <section className="lp-hero">
          <div className="lp-container lp-hero__grid">
            <div className="lp-hero__copy">
              <p className="eyebrow">Ruang pribadi untuk pelajar</p>
              <h1>
                Belajar fokus. Uang <span className="lp-highlight">tertata</span>. Progres terlihat.
              </h1>
              <p className="lp-hero__lead">
                Catat tagihan, rapikan uang, bangun kebiasaan belajar. Mulai dari keuangan minggu
                ini.
              </p>
              <div className="lp-hero__actions">
                <Link href="/dashboard" className="btn btn--primary">
                  Coba demo
                  <ArrowRight aria-hidden="true" />
                </Link>
                <Link href="/finance" className="btn btn--ghost">
                  <WalletCards aria-hidden="true" />
                  Lihat keuangan
                </Link>
              </div>
              <p className="lp-hero__note">
                <Check aria-hidden="true" />
                Tanpa daftar · data tersimpan di perangkatmu
              </p>
            </div>

            <div className="lp-hero__visual" role="img" aria-label={`Pratinjau kartu tagihan EDUCRAZY: total ${formatRupiah(summary.total)}, lunas ${formatRupiah(summary.paid)}, sisa ${formatRupiah(summary.remaining)}, ${summary.percentPaid}% lunas`}>
              <div className="lp-phone" aria-hidden="true">
                <div className="lp-phone__bar">
                  <span className="lp-phone__dots">
                    <i />
                    <i />
                    <i />
                  </span>
                  <strong>Tagihan</strong>
                  <span className="lp-phone__avatar">RP</span>
                </div>

                <div className="lp-phone__summary">
                  <div className="lp-phone__summary-top">
                    <span>Sisa tagihan</span>
                    <span className="summary-card__badge">
                      <span className="summary-card__badge-dot" />
                      {summary.percentPaid}% lunas
                    </span>
                  </div>
                  <p className="lp-phone__amount tabular">
                    <span>Rp</span>
                    {formatNumber(summary.remaining)}
                  </p>
                  <div className="lp-phone__track">
                    <span style={{ width: `${Math.max(summary.percentPaid, 2)}%` }} />
                  </div>
                  <div className="lp-phone__mini-stats">
                    <div>
                      <small>Total</small>
                      <strong className="tabular">{formatRupiah(summary.total)}</strong>
                    </div>
                    <div>
                      <small>Lunas</small>
                      <strong className="tabular">{formatRupiah(summary.paid)}</strong>
                    </div>
                  </div>
                </div>

                <div className="lp-phone__bills">
                  {previewBills.map((bill) => {
                    const due = getDueMeta(bill.dueDate, todayKey, bill.paid);
                    return (
                      <div
                        className={`bill-card bill-card--${bill.tone} bill-card--compact lp-phone__bill`}
                        key={bill.id}
                      >
                        <AppIconTile icon={bill.icon} variant={bill.iconVariant} size="sm" />
                        <div className="bill-card__info">
                          <p className="bill-card__name">{bill.name}</p>
                          <p className="bill-card__category">{bill.category}</p>
                        </div>
                        <div className="bill-card__right">
                          <p className="bill-card__amount tabular">
                            <span>Rp</span>
                            {formatNumber(bill.amount)}
                          </p>
                          <span className="bill-card__status">{due.label}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lp-float lp-float--xp" aria-hidden="true">
                <span className="lp-float__icon lp-float__icon--green">
                  <Zap />
                </span>
                <span>
                  <strong className="tabular">1.240 XP</strong>
                  <small>Profil demo</small>
                </span>
              </div>
              <div className="lp-float lp-float--streak" aria-hidden="true">
                <span className="lp-float__icon lp-float__icon--orange">
                  <Sparkles />
                </span>
                <span>
                  <strong>{summary.paidCount} tagihan lunas</strong>
                  <small>Otomatis jadi transaksi</small>
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Finance showcase ------------------------------------------ */}
        <section className="lp-section" id="keuangan">
          <div className="lp-container lp-showcase">
            <div className="lp-showcase__copy">
              <p className="eyebrow">Keuangan pribadi</p>
              <h2>Tagihan rapi. Keputusan lebih tenang.</h2>
              <p className="lp-section__lead">
                Halaman keuangan sudah bisa dipakai dengan data contoh khas mahasiswa: kos,
                internet, listrik, dan langganan.
              </p>

              <ul className="lp-check-list">
                <li>
                  <span className="lp-check-list__icon">
                    <Check aria-hidden="true" />
                  </span>
                  <div>
                    <strong>Ringkasan sekali lihat</strong>
                    <p>Total, sudah lunas, sisa tagihan, dan persentase lunas.</p>
                  </div>
                </li>
                <li>
                  <span className="lp-check-list__icon">
                    <Check aria-hidden="true" />
                  </span>
                  <div>
                    <strong>Tagihan berwarna dan mudah dikenali</strong>
                    <p>Tiap kategori punya warna dan ikon. Ketuk status untuk menandai lunas.</p>
                  </div>
                </li>
                <li>
                  <span className="lp-check-list__icon">
                    <Check aria-hidden="true" />
                  </span>
                  <div>
                    <strong>Transaksi, anggaran, dan laporan terhubung</strong>
                    <p>Melunasi tagihan otomatis tercatat sebagai pengeluaran.</p>
                  </div>
                </li>
                <li>
                  <span className="lp-check-list__icon">
                    <Check aria-hidden="true" />
                  </span>
                  <div>
                    <strong>Tampilan bulanan atau mingguan</strong>
                    <p>Ganti rentang, urutkan tagihan, dan buka kalender jatuh tempo.</p>
                  </div>
                </li>
              </ul>

              <Link href="/finance" className="btn btn--primary">
                Buka keuangan
                <ArrowRight aria-hidden="true" />
              </Link>
            </div>

            <div className="lp-board-wrap">
              <div className="lp-board surface-card" aria-hidden="true">
                <div className="lp-board__head">
                  <div>
                    <small>Ringkasan bulan ini</small>
                    <strong className="lp-board__title">Arus kas</strong>
                  </div>
                  <span className="lp-board__chip">
                    <CalendarDays />
                    {summary.count} tagihan
                  </span>
                </div>

                <div className="lp-board__cash">
                  <div>
                    <span className="lp-board__dot lp-board__dot--green" />
                    <small>Pemasukan</small>
                    <strong className="tabular">{formatRupiah(cashflow.income)}</strong>
                  </div>
                  <div>
                    <span className="lp-board__dot lp-board__dot--orange" />
                    <small>Pengeluaran</small>
                    <strong className="tabular">{formatRupiah(cashflow.expense)}</strong>
                  </div>
                  <div>
                    <span className="lp-board__dot lp-board__dot--navy" />
                    <small>Selisih bersih</small>
                    <strong className="tabular">{formatRupiah(cashflow.net)}</strong>
                  </div>
                </div>

                <div className="lp-board__stack">
                  {previewBills.slice(0, 3).map((bill) => {
                    const due = getDueMeta(bill.dueDate, todayKey, bill.paid);
                    return (
                      <div
                        className={`bill-card bill-card--${bill.tone} bill-card--compact`}
                        key={bill.id}
                      >
                        <AppIconTile icon={bill.icon} variant={bill.iconVariant} size="sm" />
                        <div className="bill-card__info">
                          <p className="bill-card__name">{bill.name}</p>
                          <p className="bill-card__category">{bill.category}</p>
                        </div>
                        <div className="bill-card__right">
                          <p className="bill-card__amount tabular">
                            <span>Rp</span>
                            {formatNumber(bill.amount)}
                          </p>
                          <span className="bill-card__status">{due.label}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="lp-board__foot">
                  <span>
                    <ShieldCheck />
                    Mode demo lokal
                  </span>
                  <span>
                    <Bell />
                    Kalender jatuh tempo
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features bento -------------------------------------------- */}
        <section className="lp-section lp-section--tint" id="fitur">
          <div className="lp-container">
            <div className="lp-section__head">
              <p className="eyebrow">Satu ruang, empat kebiasaan</p>
              <h2>Mulai dari keuangan, tumbuh bertahap.</h2>
              <p className="lp-section__lead">
                Fitur bertanda Aktif bisa langsung dipakai. Fitur bertanda Segera masih
                disiapkan.
              </p>
            </div>

            <div className="lp-bento">
              {FEATURES.map((feature) => (
                <article
                  key={feature.key}
                  className={`lp-feature surface-card lp-feature--${feature.key}`}
                >
                  <div className="lp-feature__top">
                    <AppIconTile icon={feature.icon} variant={feature.tile} size="md" />
                    <span
                      className={`pill ${
                        feature.statusTone === "success" ? "pill--success" : "pill--muted"
                      }`}
                    >
                      {feature.status}
                    </span>
                  </div>
                  <h3>{feature.title}</h3>
                  <p className="lp-feature__text">{feature.text}</p>
                  <ul className="lp-feature__points">
                    {feature.points.map((point) => (
                      <li key={point}>
                        <Check aria-hidden="true" />
                        {point}
                      </li>
                    ))}
                  </ul>
                  <Link href={feature.href} className="text-link lp-feature__link">
                    {feature.cta}
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Steps ----------------------------------------------------- */}
        <section className="lp-section" id="alur">
          <div className="lp-container">
            <div className="lp-section__head">
              <p className="eyebrow">Alur sederhana</p>
              <h2>Tiga langkah, mulai dari keuangan.</h2>
            </div>

            <ol className="lp-steps">
              {STEPS.map((step) => (
                <li className={`lp-step${step.active ? " is-active" : ""}`} key={step.number}>
                  <div className="lp-step__top">
                    <span className="lp-step__number tabular">{step.number}</span>
                    {step.status ? (
                      <span className="pill pill--success">{step.status}</span>
                    ) : null}
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* CTA ------------------------------------------------------- */}
        <section className="lp-section lp-section--cta">
          <div className="lp-container">
            <div className="lp-cta">
              <div className="lp-cta__copy">
                <p className="eyebrow">Tanpa daftar</p>
                <h2>Mulai dari tagihanmu hari ini.</h2>
                <p>
                  Tandai satu tagihan lunas dan lihat ringkasan, anggaran, serta laporan ikut
                  berubah. Semua tersimpan di perangkatmu.
                </p>
              </div>
              <div className="lp-cta__actions">
                <Link href="/dashboard" className="btn lp-btn--light">
                  Coba demo
                  <ArrowRight aria-hidden="true" />
                </Link>
                <Link href="/finance" className="btn lp-btn--outline">
                  <WalletCards aria-hidden="true" />
                  Lihat keuangan
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-container lp-footer__inner">
          <div className="lp-footer__brand">
            <Link href="/" className="logo" aria-label="EDUCRAZY — beranda">
              <span className="logo__mark" aria-hidden="true">
                <GraduationCap strokeWidth={2.4} />
              </span>
              <span className="logo__text">
                EDUCRAZY<em>.</em>
              </span>
            </Link>
            <p>Ruang pribadi untuk keuangan, belajar, produktivitas, dan hadiah pelajar.</p>
          </div>
          <nav className="lp-footer__links" aria-label="Tautan footer">
            <Link href="/dashboard">Dasbor</Link>
            <Link href="/finance">Keuangan</Link>
            <Link href="/learning">Belajar</Link>
            <Link href="/rewards">Hadiah</Link>
            <Link href="/settings">Pengaturan</Link>
          </nav>
        </div>
        <div className="lp-container lp-footer__meta">
          <span>EDUCRAZY · Demo lokal tanpa akun</span>
          <span>
            <FlaskConical aria-hidden="true" />
            Keuangan & belajar aktif · Modul lain menyusul
          </span>
        </div>
      </footer>
    </div>
  );
}
