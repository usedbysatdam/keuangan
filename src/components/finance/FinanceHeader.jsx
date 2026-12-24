"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpDown,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Layers,
} from "lucide-react";
import { SORT_OPTIONS } from "@/features/finance/finance-selectors";
import { FINANCE_TABS } from "./FinanceTabs";

const TAB_HEADING = {
  overview: "Tagihan",
  transactions: "Transaksi",
  bills: "Semua Tagihan",
  budgets: "Anggaran",
  reports: "Laporan",
};

export default function FinanceHeader({
  activeTab = "overview",
  onTabChange,
  mode,
  periodTitle,
  weekHint,
  monthValue,
  onMonthChange,
  onShift,
  onModeChange,
  sort,
  onSortChange,
  compact,
  onToggleCompact,
  onOpenCalendar,
}) {
  const [titleMenuOpen, setTitleMenuOpen] = useState(false);
  const titleMenuRef = useRef(null);

  useEffect(() => {
    if (!titleMenuOpen) return undefined;
    const handlePointerDown = (event) => {
      if (titleMenuRef.current && !titleMenuRef.current.contains(event.target)) {
        setTitleMenuOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === "Escape") setTitleMenuOpen(false);
    };
    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKey);
    };
  }, [titleMenuOpen]);

  const currentHeading = TAB_HEADING[activeTab] || "Tagihan";

  return (
    <header className="finance-header">
      <div className="finance-header__title" ref={titleMenuRef}>
        <button
          type="button"
          className="finance-title-trigger"
          onClick={() => setTitleMenuOpen((open) => !open)}
          aria-expanded={titleMenuOpen}
          aria-haspopup="menu"
        >
          <h1>{currentHeading}</h1>
          <ChevronDown
            className={`finance-title-trigger__chevron${titleMenuOpen ? " is-open" : ""}`}
            aria-hidden="true"
          />
        </button>

        <AnimatePresence>
          {titleMenuOpen ? (
            <motion.div
              className="finance-title-menu"
              role="menu"
              aria-label="Pilih tampilan keuangan"
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.97 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            >
              {FINANCE_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    className={`finance-title-menu__item${active ? " is-active" : ""}`}
                    onClick={() => {
                      onTabChange?.(tab.id);
                      setTitleMenuOpen(false);
                    }}
                  >
                    <Icon aria-hidden="true" />
                    <span>{tab.id === "overview" ? "Tagihan (Ringkasan)" : tab.label}</span>
                    {active ? <Check className="finance-title-menu__check" aria-hidden="true" /> : null}
                  </button>
                );
              })}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <div className="finance-controls" role="toolbar" aria-label="Kontrol tagihan">
        <div className="finance-controls__cluster finance-unified-pill">
          <button
            type="button"
            className="icon-btn finance-controls__step"
            onClick={() => onShift(-1)}
            aria-label={mode === "month" ? "Bulan sebelumnya" : "Minggu sebelumnya"}
            title={mode === "month" ? "Bulan sebelumnya" : "Minggu sebelumnya"}
          >
            <ChevronLeft aria-hidden="true" />
          </button>

          <div className="period-display">
            {mode === "month" ? (
              <label className="period-display__month" title="Pilih bulan">
                <span className="period-display__title tabular">{periodTitle}</span>
                <input
                  type="month"
                  value={monthValue}
                  onChange={(event) => onMonthChange(event.target.value)}
                  aria-label="Pilih bulan tagihan"
                />
              </label>
            ) : (
              <span className="period-display__title tabular" title={weekHint}>
                {periodTitle}
              </span>
            )}

            <label className="period-display__mode" title="Ubah rentang tampilan">
              <span>{mode === "month" ? "Bulanan" : "Mingguan"}</span>
              <ChevronDown aria-hidden="true" />
              <select
                value={mode}
                onChange={(event) => onModeChange(event.target.value)}
                aria-label="Rentang tampilan"
              >
                <option value="month">Bulanan</option>
                <option value="week">Mingguan</option>
              </select>
            </label>
          </div>

          <button
            type="button"
            className="icon-btn finance-controls__step"
            onClick={() => onShift(1)}
            aria-label={mode === "month" ? "Bulan berikutnya" : "Minggu berikutnya"}
            title={mode === "month" ? "Bulan berikutnya" : "Minggu berikutnya"}
          >
            <ChevronRight aria-hidden="true" />
          </button>

          <span className="tool-cluster__divider" aria-hidden="true" />

          <label
            className="tool-select"
            data-tooltip="Urutkan tagihan"
            title="Urutkan tagihan"
          >
            <ArrowUpDown aria-hidden="true" />
            <span className="sr-only">Urutkan tagihan</span>
            <select
              value={sort}
              onChange={(event) => onSortChange(event.target.value)}
              aria-label="Urutkan tagihan"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className={`icon-btn tool-stack-btn${!compact ? " is-stack-active" : ""}`}
            onClick={onToggleCompact}
            aria-pressed={!compact}
            aria-label={compact ? "Aktifkan tampilan kartu bertumpuk" : "Aktifkan tampilan daftar ringkas"}
            title={compact ? "Tampilan kartu bertumpuk" : "Tampilan ringkas"}
            data-tooltip={compact ? "Kartu bertumpuk" : "Daftar ringkas"}
          >
            <Layers aria-hidden="true" />
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={onOpenCalendar}
            aria-label="Buka kalender jatuh tempo"
            title="Kalender jatuh tempo"
            data-tooltip="Kalender jatuh tempo"
          >
            <Calendar aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
