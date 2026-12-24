"use client";

import { motion } from "framer-motion";
import { ChartColumn, LayoutGrid, PiggyBank, ReceiptText, ArrowLeftRight } from "lucide-react";

export const FINANCE_TABS = [
  { id: "overview", label: "Ringkasan", icon: LayoutGrid },
  { id: "transactions", label: "Transaksi", icon: ArrowLeftRight },
  { id: "bills", label: "Tagihan", icon: ReceiptText },
  { id: "budgets", label: "Anggaran", icon: PiggyBank },
  { id: "reports", label: "Laporan", icon: ChartColumn },
];

export default function FinanceTabs({ activeTab, onChange }) {
  const handleKeyDown = (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const index = FINANCE_TABS.findIndex((tab) => tab.id === activeTab);
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const next = FINANCE_TABS[(index + direction + FINANCE_TABS.length) % FINANCE_TABS.length];
    onChange(next.id);
    window.requestAnimationFrame(() => {
      document.getElementById(`finance-tab-${next.id}`)?.focus();
    });
  };

  return (
    <div className="finance-tabs" role="tablist" aria-label="Bagian keuangan" onKeyDown={handleKeyDown}>
      {FINANCE_TABS.map((tab) => {
        const active = tab.id === activeTab;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            id={`finance-tab-${tab.id}`}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={`finance-panel-${tab.id}`}
            tabIndex={active ? 0 : -1}
            className={`finance-tab${active ? " is-active" : ""}`}
            onClick={() => onChange(tab.id)}
          >
            {active ? (
              <motion.span
                layoutId="finance-tab-pill"
                className="finance-tab__bg"
                transition={{ type: "spring", stiffness: 430, damping: 36 }}
              />
            ) : null}
            <Icon aria-hidden="true" />
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
