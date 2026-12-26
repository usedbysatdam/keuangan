"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeftRight,
  CalendarClock,
  ChartColumn,
  LayoutGrid,
  MessageSquareText,
  PiggyBank,
  Plus,
  ReceiptText,
  ScanLine,
} from "lucide-react";

export default function FloatingDock({
  compact,
  onOpenCalendar,
  onOpenScan,
  onAdd,
  onToggleCompact,
  onGoTab,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const dockRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handlePointerDown = (event) => {
      if (dockRef.current && !dockRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen]);

  const runAction = (fn) => {
    setMenuOpen(false);
    fn();
  };

  const quickActions = [
    {
      id: "transaction",
      label: "Tambah Transaksi",
      icon: ArrowLeftRight,
      tone: "coral",
      onClick: () => runAction(() => onAdd("transaction")),
    },
    {
      id: "scan",
      label: "Scan Struk",
      icon: ScanLine,
      tone: "teal",
      onClick: () => runAction(() => onOpenScan?.()),
    },
    {
      id: "chat",
      label: "Catat lewat Chat",
      icon: MessageSquareText,
      tone: "amber",
      onClick: () => runAction(() => onAdd("chat")),
    },
    {
      id: "bill",
      label: "Tambah Tagihan",
      icon: ReceiptText,
      tone: "violet",
      onClick: () => runAction(() => onAdd("bill")),
    },
    {
      id: "budgets",
      label: "Kelola Anggaran",
      icon: PiggyBank,
      tone: "emerald",
      onClick: () => runAction(() => onGoTab?.("budgets")),
    },
    {
      id: "reports",
      label: "Lihat Laporan",
      icon: ChartColumn,
      tone: "sky",
      onClick: () => runAction(() => onGoTab?.("reports")),
    },
  ];

  return (
    <div className="finance-dock-wrap" ref={dockRef}>
      <AnimatePresence>
        {menuOpen ? (
          <motion.div
            className="dock-menu"
            role="menu"
            aria-label="Menu tambah cepat"
            initial={{ opacity: 0, y: 14, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.94 }}
            transition={{ type: "spring", stiffness: 440, damping: 30 }}
          >
            {quickActions.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  className="dock-menu__item"
                  onClick={item.onClick}
                >
                  <span className={`dock-menu__icon dock-menu__icon--${item.tone}`} aria-hidden="true">
                    <Icon />
                  </span>
                  <span className="dock-menu__label">{item.label}</span>
                </button>
              );
            })}
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="finance-dock" role="toolbar" aria-label="Aksi cepat keuangan">
        <motion.button
          type="button"
          className="dock-btn dock-btn--glass dock-btn--small"
          onClick={onOpenCalendar}
          aria-label="Buka kalender jatuh tempo"
          data-tooltip="Kalender jatuh tempo"
          whileHover={{ y: -3, scale: 1.04 }}
          whileTap={{ scale: 0.92 }}
          transition={{ type: "spring", stiffness: 430, damping: 26 }}
        >
          <CalendarClock aria-hidden="true" />
        </motion.button>

        <motion.button
          type="button"
          className={`dock-btn dock-btn--glass dock-btn--primary${menuOpen ? " is-open" : ""}`}
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-haspopup="menu"
          aria-label="Buka menu tambah transaksi atau tagihan"
          data-tooltip={menuOpen ? "Tutup menu" : "Tambah cepat"}
          whileHover={{ y: -4, scale: 1.05 }}
          whileTap={{ scale: 0.92 }}
          transition={{ type: "spring", stiffness: 430, damping: 26 }}
        >
          <motion.span
            className="dock-btn__plus"
            animate={{ rotate: menuOpen ? 45 : 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 26 }}
          >
            <Plus aria-hidden="true" />
          </motion.span>
        </motion.button>

        <motion.button
          type="button"
          className={`dock-btn dock-btn--glass dock-btn--small${compact ? " is-active" : ""}`}
          onClick={onToggleCompact}
          aria-pressed={compact}
          aria-label={compact ? "Tampilan padat aktif. Ganti ke kartu bertumpuk." : "Gunakan tampilan padat"}
          data-tooltip={compact ? "Kartu bertumpuk" : "Tampilan padat"}
          whileHover={{ y: -3, scale: 1.04 }}
          whileTap={{ scale: 0.92 }}
          transition={{ type: "spring", stiffness: 430, damping: 26 }}
        >
          <LayoutGrid aria-hidden="true" />
        </motion.button>
      </div>
    </div>
  );
}
