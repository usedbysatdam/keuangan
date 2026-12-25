"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Bell,
  CircleCheck,
  Download,
  FlaskConical,
  Link as LinkIcon,
  Lock,
  RotateCcw,
  Send,
  ShieldCheck,
  UserRound,
  WalletCards,
} from "lucide-react";
import { useToast } from "@/components/shared/Toast";
import { useFinance } from "@/features/finance/finance-context";
import { DEMO_USER } from "@/features/gamification/demo-user";
import { formatNumber } from "@/lib/utils/currency";

const ROADMAP = [
  {
    label: "Fase 1 · Fondasi & design system",
    detail: "App shell, navigasi, komponen dasar, tipografi, dan motion.",
    state: "done",
  },
  {
    label: "Fase 2 · Keuangan interaktif",
    detail: "Tagihan, transaksi, anggaran, laporan, kalender, dan mode lokal.",
    state: "done",
  },
  {
    label: "Fase 3 · Akun & sinkronisasi",
    detail: "Supabase Auth, PostgreSQL dengan RLS, dan sinkronisasi antar perangkat.",
    state: "next",
  },
  {
    label: "Fase 4 · Belajar & produktivitas",
    detail: "Materi, kuis, tugas, jadwal, dan pengingat Telegram.",
    state: "planned",
  },
  {
    label: "Fase 5 · Gamifikasi & hadiah",
    detail: "XP nyata, streak, lencana, dan hadiah yang terhubung ke aktivitas.",
    state: "planned",
  },
];

export default function SettingsPageClient() {
  const { bills, transactions, budgets, resetDemoData, todayKey } = useFinance();
  const { toast } = useToast();
  const [confirmReset, setConfirmReset] = useState(false);
  const [chatId, setChatId] = useState("");
  const [chatIdStatus, setChatIdStatus] = useState("");
  const [linking, setLinking] = useState(false);
  const user = DEMO_USER;

  const handleExport = () => {
    const payload = {
      app: "EDUCRAZY",
      version: 1,
      exportedAt: new Date().toISOString(),
      finance: { bills, transactions, budgets },
    };
    try {
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `educrazy-data-${todayKey}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast({
        title: "Data diunduh",
        description: `Berkas JSON berisi ${bills.length} tagihan dan ${transactions.length} transaksi.`,
        tone: "success",
      });
    } catch {
      toast({
        title: "Gagal mengunduh data",
        description: "Peramban menolak pembuatan berkas. Coba lagi dari perangkat lain.",
        tone: "danger",
      });
    }
  };

  const handleReset = () => {
    resetDemoData();
    setConfirmReset(false);
    toast({
      title: "Data demo dipulihkan",
      description: "Tagihan, transaksi, dan anggaran kembali ke kondisi awal.",
      tone: "success",
    });
  };

  const handleLinkTelegram = async () => {
    const value = chatId.trim();
    if (!value) {
      toast({ title: "Chat ID kosong", description: "Masukkan Chat ID dari bot Telegram.", tone: "danger" });
      return;
    }
    setLinking(true);
    try {
      const res = await fetch("/api/telegram/link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: Number(value) }),
      });
      if (!res.ok) throw new Error("Gagal menghubungkan");
      setChatIdStatus("connected");
      setChatId("");
      toast({ title: "Telegram terhubung", description: `Chat ID ${value} sudah terhubung.`, tone: "success" });
    } catch {
      setChatIdStatus("error");
      toast({ title: "Gagal menghubungkan", description: "Pastikan server berjalan dan chat_id valid.", tone: "danger" });
    } finally {
      setLinking(false);
    }
  };

  return (
    <div className="settings-page">
      <header className="settings-head">
        <p className="eyebrow">Akun & data</p>
        <h1>Pengaturan</h1>
        <p className="settings-head__lead">
          Atur data demo lokal dan lihat status pengembangan EDUCRAZY. Pengaturan akun penuh hadir
          bersama Supabase Auth di fase berikutnya.
        </p>
      </header>

      <div className="settings-grid">
        <section className="settings-card surface-card settings-card--profile" aria-labelledby="settings-profile-title">
          <div className="settings-profile">
            <span className="settings-profile__avatar" aria-hidden="true">
              {user.initials}
            </span>
            <div className="settings-profile__copy">
              <h2 id="settings-profile-title">{user.name}</h2>
              <p>{user.role}</p>
              <span className="pill pill--muted">
                <FlaskConical aria-hidden="true" />
                Profil demo
              </span>
            </div>
          </div>
          <dl className="settings-facts">
            <div>
              <dt>Email demo</dt>
              <dd>{user.email}</dd>
            </div>
            <div>
              <dt>Level saat ini</dt>
              <dd>
                Level {user.level} · {user.levelTitle}
              </dd>
            </div>
            <div>
              <dt>Total XP</dt>
              <dd className="tabular">{formatNumber(user.xp)} XP</dd>
            </div>
            <div>
              <dt>Bergabung</dt>
              <dd>{user.joinedLabel}</dd>
            </div>
          </dl>
          <p className="settings-note">
            <UserRound aria-hidden="true" />
            <span>
              Nama, email, dan level di atas berasal dari profil demo. Login, verifikasi email, dan
              edit profil akan aktif setelah fase akun selesai.
            </span>
          </p>
        </section>

        <section className="settings-card surface-card settings-card--data" aria-labelledby="settings-data-title">
          <div className="settings-card__head">
            <div>
              <h2 id="settings-data-title">Data keuangan lokal</h2>
              <p>Semua perubahan tersimpan otomatis di peramban perangkat ini.</p>
            </div>
            <WalletCards aria-hidden="true" className="settings-card__glyph" />
          </div>

          <dl className="settings-stats">
            <div>
              <dt>Tagihan</dt>
              <dd className="tabular">{bills.length}</dd>
            </div>
            <div>
              <dt>Transaksi</dt>
              <dd className="tabular">{transactions.length}</dd>
            </div>
            <div>
              <dt>Anggaran</dt>
              <dd className="tabular">{budgets.length}</dd>
            </div>
          </dl>

          <div className="settings-actions">
            <button type="button" className="btn btn--soft" onClick={handleExport}>
              <Download aria-hidden="true" />
              Unduh data (JSON)
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setConfirmReset((value) => !value)}
              aria-expanded={confirmReset}
            >
              <RotateCcw aria-hidden="true" />
              Reset data demo
            </button>
          </div>

          {confirmReset ? (
            <div className="settings-confirm" role="group" aria-label="Konfirmasi reset data demo">
              <p>
                Semua tagihan, transaksi, dan anggaran yang kamu ubah di perangkat ini akan diganti
                dengan data demo awal. Tindakan ini tidak bisa dibatalkan.
              </p>
              <div className="settings-confirm__actions">
                <button
                  type="button"
                  className="btn btn--soft btn--sm"
                  onClick={() => setConfirmReset(false)}
                >
                  Batal
                </button>
                <button type="button" className="btn btn--danger btn--sm" onClick={handleReset}>
                  Ya, reset data
                </button>
              </div>
            </div>
          ) : null}

          <p className="settings-note">
            <ShieldCheck aria-hidden="true" />
            <span>
              Kunci penyimpanan: <code>educrazy.finance.v1</code>. Data tidak dikirim ke server mana
              pun pada fase demo ini.
            </span>
          </p>
        </section>

        <section className="settings-card surface-card settings-card--telegram" aria-labelledby="settings-telegram-title">
          <div className="settings-card__head">
            <div>
              <h2 id="settings-telegram-title">Telegram Bot</h2>
              <p>Hubungkan bot untuk mencatat pengeluaran dan menerima pengingat tagihan.</p>
            </div>
            <Send aria-hidden="true" className="settings-card__glyph" />
          </div>

          <div className="settings-telegram-form">
            <label htmlFor="telegram-chat-id" className="settings-label">
              Chat ID Telegram
            </label>
            <div className="settings-telegram-row">
              <input
                id="telegram-chat-id"
                type="text"
                inputMode="numeric"
                className="input"
                placeholder="Contoh: 123456789"
                value={chatId}
                onChange={(event) => setChatId(event.target.value)}
              />
              <button
                type="button"
                className="btn btn--soft"
                onClick={handleLinkTelegram}
                disabled={linking}
              >
                <LinkIcon aria-hidden="true" />
                {linking ? "Menghubungkan..." : "Hubungkan"}
              </button>
            </div>
          </div>

          <p className="settings-note">
            <Send aria-hidden="true" />
            <span>
              Kirim <code>/start</code> ke bot Telegram untuk melihat Chat ID kamu. Setelah
              terhubung, pesan seperti <code>kopi 20rb</code> akan masuk ke transaksi keuangan.
              Pengingat tagihan dikirim otomatis untuk jatuh tempo dalam 2 hari.
            </span>
          </p>
        </section>

        <section className="settings-card surface-card settings-card--status" aria-labelledby="settings-status-title">
          <div className="settings-card__head">
            <div>
              <h2 id="settings-status-title">Status pengembangan</h2>
              <p>Transparan soal apa yang sudah jalan dan apa yang belum.</p>
            </div>
            <Bell aria-hidden="true" className="settings-card__glyph" />
          </div>

          <ol className="settings-roadmap">
            {ROADMAP.map((item) => (
              <li key={item.label} className={`settings-roadmap__item is-${item.state}`}>
                <span className="settings-roadmap__icon" aria-hidden="true">
                  {item.state === "done" ? <CircleCheck /> : item.state === "next" ? <Lock /> : <Bell />}
                </span>
                <div>
                  <strong>{item.label}</strong>
                  <p>{item.detail}</p>
                </div>
                <span
                  className={`pill ${
                    item.state === "done"
                      ? "pill--success"
                      : item.state === "next"
                        ? "pill--warning"
                        : "pill--muted"
                  }`}
                >
                  {item.state === "done" ? "Selesai" : item.state === "next" ? "Berikutnya" : "Rencana"}
                </span>
              </li>
            ))}
          </ol>

          <Link href="/finance" className="text-link settings-roadmap__link">
            Buka modul yang sudah aktif: Keuangan
          </Link>
        </section>
      </div>
    </div>
  );
}
