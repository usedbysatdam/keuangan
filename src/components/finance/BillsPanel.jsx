"use client";

import { useMemo, useState } from "react";
import { Plus, ReceiptText, Search, X } from "lucide-react";
import BillStack from "./BillStack";
import EmptyState from "@/components/shared/EmptyState";

const STATUS_FILTERS = [
  { id: "all", label: "Semua" },
  { id: "unpaid", label: "Belum lunas" },
  { id: "paid", label: "Lunas" },
];

export default function BillsPanel({
  bills,
  summary,
  statusFilter,
  onStatusChange,
  todayKey,
  compact,
  onTogglePaid,
  onOpenAdd,
  onDeleteBill,
}) {
  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  const visibleBills = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return bills;
    return bills.filter((bill) =>
      `${bill.name} ${bill.category}`.toLowerCase().includes(q)
    );
  }, [bills, query]);

  const counts = {
    all: summary.count,
    unpaid: summary.unpaidCount,
    paid: summary.paidCount,
  };

  const hasAnyInPeriod = summary.count > 0;
  const resetFilters = () => {
    setQuery("");
    onStatusChange("all");
  };

  return (
    <div className="finance-panel">
      <div className="list-toolbar surface-card">
        <div className="list-toolbar__search">
          <Search aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            placeholder="Cari tagihan atau kategori..."
            aria-label="Cari tagihan"
          />
          {query ? (
            <button
              type="button"
              className="list-toolbar__clear"
              onClick={() => setQuery("")}
              aria-label="Hapus pencarian"
            >
              <X aria-hidden="true" />
            </button>
          ) : null}
        </div>
        <button
          type="button"
          className="btn btn--primary btn--sm list-toolbar__add"
          onClick={() => onOpenAdd("bill")}
        >
          <Plus aria-hidden="true" />
          Tagihan
        </button>
      </div>

      <div className="filter-row" role="group" aria-label="Filter status tagihan">
        {STATUS_FILTERS.map((filter) => (
          <button
            key={filter.id}
            type="button"
            className={`filter-chip${statusFilter === filter.id ? " is-active" : ""}`}
            onClick={() => onStatusChange(filter.id)}
            aria-pressed={statusFilter === filter.id}
          >
            {filter.label}
            <span className="filter-chip__count tabular">{counts[filter.id]}</span>
          </button>
        ))}
        <span className="filter-row__spacer" />
        <span className={`filter-row__summary${searchFocused ? " is-focused" : ""}`}>
          {visibleBills.length} dari {summary.count} tagihan
        </span>
      </div>

      {visibleBills.length > 0 ? (
        <BillStack
          bills={visibleBills}
          todayKey={todayKey}
          compact={compact}
          onTogglePaid={onTogglePaid}
          onDeleteBill={onDeleteBill}
        />
      ) : hasAnyInPeriod ? (
        <div className="surface-card">
          <EmptyState
            icon={Search}
            title="Tidak ada tagihan yang cocok"
            description="Coba kata kunci lain atau tampilkan semua status tagihan."
            action={{ label: "Reset filter", icon: X, onClick: resetFilters }}
          />
        </div>
      ) : (
        <div className="surface-card">
          <EmptyState
            icon={ReceiptText}
            title="Periode ini masih kosong"
            description="Tambahkan tagihan pertama untuk periode yang sedang kamu lihat."
            action={{ label: "Tambah tagihan", icon: Plus, onClick: () => onOpenAdd("bill") }}
          />
        </div>
      )}
    </div>
  );
}
