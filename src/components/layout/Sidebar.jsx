"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ChevronRight, Flame } from "lucide-react";
import { NAV_SECTIONS } from "./nav-config";
import Logo from "./Logo";
import { DEMO_USER, getLevelProgress } from "@/features/gamification/demo-user";
import { formatNumber } from "@/lib/utils/currency";

export default function Sidebar() {
  const pathname = usePathname();
  const user = DEMO_USER;
  const progress = getLevelProgress(user);

  return (
    <aside className="sidebar" aria-label="Navigasi utama">
      <div className="sidebar__head">
        <Logo href="/dashboard" />
        <span className="sidebar__mode" title="Data tersimpan di perangkat ini">
          Demo lokal
        </span>
      </div>

      <nav className="sidebar__nav" aria-label="Menu aplikasi">
        {NAV_SECTIONS.map((section) => (
          <div className="sidebar__section" key={section.title}>
            <p className="sidebar__label">{section.title}</p>
            <ul className="sidebar__list">
              {section.items.map((item) => {
                const active =
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`sidebar-link${active ? " is-active" : ""}`}
                      aria-current={active ? "page" : undefined}
                    >
                      {active ? (
                        <motion.span
                          layoutId="sidebar-active-pill"
                          className="sidebar-link__bg"
                          transition={{ type: "spring", stiffness: 430, damping: 36 }}
                        />
                      ) : null}
                      <Icon className="sidebar-link__icon" aria-hidden="true" />
                      <span className="sidebar-link__label">{item.label}</span>
                      {item.href === "/rewards" ? (
                        <span className="sidebar-link__badge tabular">
                          <Flame aria-hidden="true" />
                          {user.streak}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="sidebar__footer">
        <Link href="/rewards" className="level-card" aria-label={`Level ${user.level}, ${formatNumber(user.xp)} XP`}>
          <div className="level-card__top">
            <span className="level-card__kicker">Level {user.level}</span>
            <span className="level-card__xp tabular">{formatNumber(user.xp)} XP</span>
          </div>
          <div className="level-card__title">{user.levelTitle}</div>
          <div
            className="level-card__track"
            role="progressbar"
            aria-label="Progres ke level berikutnya"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress.percent}
          >
            <span style={{ width: `${progress.percent}%` }} />
          </div>
          <div className="level-card__meta">
            <span>{progress.remaining} XP lagi ke Level {user.level + 1}</span>
            <ChevronRight aria-hidden="true" />
          </div>
        </Link>

        <Link href="/settings" className="sidebar-profile" aria-label="Buka pengaturan profil">
          <span className="avatar avatar--soft">{user.initials}</span>
          <span className="sidebar-profile__copy">
            <strong>{user.name}</strong>
            <small>{user.role}</small>
          </span>
          <ChevronRight className="sidebar-profile__chevron" aria-hidden="true" />
        </Link>
      </div>
    </aside>
  );
}
