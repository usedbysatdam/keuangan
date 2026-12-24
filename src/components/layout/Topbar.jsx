"use client";

import Link from "next/link";
import { ChevronRight, Flame, Zap } from "lucide-react";
import Logo from "./Logo";
import { DEMO_USER } from "@/features/gamification/demo-user";
import { formatNumber } from "@/lib/utils/currency";

export default function Topbar({ meta }) {
  const user = DEMO_USER;

  return (
    <header className="topbar">
      <div className="topbar__left">
        <span className="topbar__mobile-brand">
          <Logo compact href="/dashboard" />
        </span>
        <div className="topbar__crumbs" aria-label="Lokasi halaman">
          <span>Ruang pribadi</span>
          <ChevronRight aria-hidden="true" />
          <strong>{meta.label}</strong>
        </div>
        <span className="topbar__mobile-title">{meta.label}</span>
      </div>

      <div className="topbar__actions">
        <Link
          href="/rewards"
          className="topbar-chip topbar-chip--xp"
          aria-label={`${formatNumber(user.xp)} XP. Buka halaman hadiah.`}
        >
          <Zap aria-hidden="true" />
          <span className="tabular">{formatNumber(user.xp)} XP</span>
        </Link>
        <Link
          href="/rewards"
          className="topbar-chip topbar-chip--streak"
          aria-label={`Streak ${user.streak} hari. Buka halaman hadiah.`}
        >
          <Flame aria-hidden="true" />
          <span className="tabular">{user.streak}</span>
        </Link>
        <Link href="/settings" className="topbar-avatar" aria-label="Buka pengaturan profil">
          {user.initials}
        </Link>
      </div>
    </header>
  );
}
