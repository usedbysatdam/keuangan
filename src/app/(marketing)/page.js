import Link from "next/link";
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  CircleCheck,
  FlaskConical,
  Gift,
  GraduationCap,
  ListChecks,
  ShieldCheck,
  Sparkles,
  Trophy,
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
    "EDUCRAZY menyatukan keuangan pribadi, belajar, produktivitas, dan gamifikasi untuk pelajar. Modul keuangan sudah aktif dan bisa dicoba langsung.",
};

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    key: "finance",
    status: "Aktif sekarang",
    statusTone: "success",
    icon: "wallet",
    tile: "white-green",
    title: "Keuangan pribadi",
    text: "Tagihan berwarna, ringkasan sisa pembayaran, transaksi, anggaran, laporan, dan kalender jatuh tempo.",
    points: ["Tandai lunas sekali ketuk", "Anggaran otomatis dari transaksi", "Data tersimpan di perangkat"],
  },
  {
    key: "learning",
    status: "Tahap berikutnya",
    statusTone: "muted",
    icon: "graduation-cap",
    tile: "soft-blue",
    title: "Belajar terarah",
    text: "Materi singkat literasi keuangan dan manajemen waktu, lengkap dengan kuis serta target mingguan.",
    points: ["Sesi 10–15 menit", "Kuis & pengulangan", "Target mingguan"],
  },
  {
    key: "productivity",
    status: "Tahap berikutnya",
    statusTone: "muted",
    icon: "list-checks",
    tile: "soft-teal",
    title: "Produktivitas",
    text: "Daftar tugas, blok jadwal, dan pengingat Telegram agar deadline kuliah tidak menumpuk.",
    points: ["Tugas & prioritas", "Jadwal mingguan", "Pengingat Telegram"],
  },
  {
    key: "rewards",
    status: "Tahap berikutnya",
    statusTone: "muted",
    icon: "gift",
    tile: "soft-orange",
    title: "Hadiah & XP",
    text: "XP dihitung dari kebiasaan nyata, ditemani streak, lencana, dan hadiah yang membangun.",
    points: ["XP transparan", "Streak harian", "Koleksi lencana"],
  },
  {
    key: "privacy",
    status: "Rencana fase akun",
    statusTone: "muted",
    icon: "shield-check",
    tile: "soft-navy",
    title: "Akun & privasi",
    text: "Login dan sinkronisasi memakai Supabase Auth dan PostgreSQL dengan Row Level Security per pengguna.",
    points: ["Data terisolasi per akun", "RLS di tabel privat", "Sinkron antar perangkat"],
  },
];

const STEPS = [
  {
    number: "01",
    title: "Catat keuanganmu",
    text: "Tambahkan tagihan dan transaksi. Ringkasan, anggaran, dan laporan langsung ikut terbarui.",
    status: "Aktif di demo",
    active: true,
  },
  {
    number: "02",
    title: "Bangun ritme belajar & tugas",
    text: "Sesi belajar singkat dan daftar tugas yang realistis menjaga fokus tetap terarah.",
    status: "Tahap berikutnya",
    active: false,
  },
  {
    number: "03",
    title: "Kumpulkan XP & hadiah",
    text: "Kebiasaan yang konsisten memberi XP, streak, dan lencana—bukan angka palsu.",
    status: "Tahap berikutnya",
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
                EDUCRAZY menyatukan catatan keuangan, kebiasaan belajar, dan produktivitas dalam
                satu ruang yang tenang. Mulai dari tagihanmu hari ini—modul lain menyusul tanpa
                janji kosong.
              </p>
              <div className="lp-hero__actions">
                <Link href="/dashboard" className="btn btn--primary">
                  Coba demo gratis
                  <ArrowRight aria-hidden="true" />
                </Link>
                <Link href="/finance" className="btn btn--ghost">
                  <WalletCards aria-hidden="true" />
                  Lihat halaman keuangan
                </Link>
              </div>
              <p className="lp-hero__note">
                <Check aria-hidden="true" />
                Tanpa daftar · data demo tersimpan di perangkatmu sendiri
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

          <div className="lp-container">
            <ul className="lp-status-row" aria-label="Status modul saat ini">
              <li className="is-active">
                <CircleCheck aria-hidden="true" />
                Fondasi & keuangan: aktif di demo
              </li>
              <li>
                <BookOpen aria-hidden="true" />
                Belajar: tahap berikutnya
              </li>
              <li>
                <ListChecks aria-hidden="true" />
                Produktivitas: tahap berikutnya
              </li>
              <li>
                <Trophy aria-hidden="true" />
                Hadiah & XP: tahap berikutnya
              </li>
            </ul>
          </div>
        </section>

        {/* Finance showcase ------------------------------------------ */}
        <section className="lp-section" id="keuangan">
          <div className="lp-container lp-showcase">
            <div className="lp-showcase__copy">
              <p className="eyebrow">Keuangan pribadi · sudah aktif</p>
              <h2>Tagihan rapi. Keputusan lebih tenang.</h2>
              <p className="lp-section__lead">
                Halaman keuangan sudah berfungsi penuh dengan data contoh yang mirip kebutuhan
                mahasiswa: kos, internet, listrik, langganan, dan gaya hidup.
              </p>

              <ul className="lp-check-list">
                <li>
                  <span className="lp-check-list__icon">
                    <Check aria-hidden="true" />
                  </span>
                  <div>
                    <strong>Ringkasan sekali lihat</strong>
                    <p>Total, sudah lunas, sisa tagihan, dan persentase lunas dengan angka tabular.</p>
                  </div>
                </li>
                <li>
                  <span className="lp-check-list__icon">
                    <Check aria-hidden="true" />
                  </span>
                  <div>
                    <strong>Kartu tagihan berwarna dengan app-icon tile</strong>
                    <p>Tiap kategori punya warna dan ikon sendiri. Ketuk lencana waktu untuk lunas.</p>
                  </div>
                </li>
                <li>
                  <span className="lp-check-list__icon">
                    <Check aria-hidden="true" />
                  </span>
                  <div>
                    <strong>Transaksi, anggaran, dan laporan saling terhubung</strong>
                    <p>Melunasi tagihan otomatis mencatat pengeluaran. Anggaran dan grafik ikut bergerak.</p>
                  </div>
                </li>
                <li>
                  <span className="lp-check-list__icon">
                    <Check aria-hidden="true" />
                  </span>
                  <div>
                    <strong>Tampilan bulanan atau mingguan</strong>
                    <p>Ganti rentang, urutkan tagihan, buka kalender jatuh tempo, dan tambah data baru.</p>
                  </div>
                </li>
              </ul>

              <Link href="/finance" className="btn btn--primary">
                Coba halaman keuangan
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
                    Kalender & pengingat siap dipakai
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
              <h2>Dibangun bertahap, jujur soal status.</h2>
              <p className="lp-section__lead">
                Tidak ada tombol yang berpura-pura berfungsi. Yang sudah aktif bisa langsung
                dipakai; yang belum, ditandai jelas sebagai rencana.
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
                  {feature.key === "finance" ? (
                    <Link href="/finance" className="text-link lp-feature__link">
                      Buka sekarang
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  ) : feature.key === "learning" ? (
                    <Link href="/learning" className="text-link lp-feature__link">
                      Lihat rencana modul
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  ) : feature.key === "productivity" ? (
                    <Link href="/productivity" className="text-link lp-feature__link">
                      Lihat rencana modul
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  ) : feature.key === "rewards" ? (
                    <Link href="/rewards" className="text-link lp-feature__link">
                      Lihat rencana modul
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  ) : (
                    <Link href="/settings" className="text-link lp-feature__link">
                      Buka pengaturan
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  )}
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
              <h2>Tiga langkah, dikerjakan bertahap.</h2>
            </div>

            <ol className="lp-steps">
              {STEPS.map((step) => (
                <li className={`lp-step${step.active ? " is-active" : ""}`} key={step.number}>
                  <div className="lp-step__top">
                    <span className="lp-step__number tabular">{step.number}</span>
                    <span className={`pill ${step.active ? "pill--success" : "pill--muted"}`}>
                      {step.status}
                    </span>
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
                <p className="eyebrow">Mulai tanpa risiko</p>
                <h2>Mulai dari tagihanmu hari ini.</h2>
                <p>
                  Buka demo, tandai satu tagihan lunas, dan lihat ringkasan, anggaran, serta
                  laporan ikut berubah. Semua tersimpan di perangkatmu.
                </p>
              </div>
              <div className="lp-cta__actions">
                <Link href="/dashboard" className="btn lp-btn--light">
                  Buka dasbor
                  <ArrowRight aria-hidden="true" />
                </Link>
                <Link href="/finance" className="btn lp-btn--outline">
                  <WalletCards aria-hidden="true" />
                  Langsung ke keuangan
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
            <p>
              Ruang pribadi untuk keuangan, belajar, produktivitas, dan hadiah pelajar. Demo fase
              fondasi dan keuangan.
            </p>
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
            Fase 1 & 2 aktif · Fase berikutnya segera
          </span>
        </div>
      </footer>
    </div>
  );
}
