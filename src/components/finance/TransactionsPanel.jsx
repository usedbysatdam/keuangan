"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  ScanLine,
  Search,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import AppIconTile from "@/components/shared/AppIconTile";
import EmptyState from "@/components/shared/EmptyState";
import { useToast } from "@/components/shared/Toast";
import { useFinance } from "@/features/finance/finance-context";
import { groupTransactionsByDate } from "@/features/finance/finance-selectors";
import { formatRupiah, formatSignedRupiah } from "@/lib/utils/currency";
import { getRelativeDayLabel } from "@/lib/utils/date";

const TYPE_FILTERS = [
  { id: "all", label: "Semua" },
  { id: "expense", label: "Pengeluaran" },
  { id: "income", label: "Pemasukan" },
];

export default function TransactionsPanel({
  transactions,
  todayKey,
  onOpenAdd,
  onOpenScan,
  highlightId,
  periodCaption,
}) {
  const { deleteTransaction } = useFinance();
  const { toast } = useToast();
  const [typeFilter, setTypeFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of transactions) {
      if (tx.type === "income") income += tx.amount;
      else expense += tx.amount;
    }
    return { income, expense, net: income - expense };
  }, [transactions]);

  const counts = useMemo(
    () => ({
      all: transactions.length,
      expense: transactions.filter((tx) => tx.type === "expense").length,
      income: transactions.filter((tx) => tx.type === "income").length,
    }),
    [transactions]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== "all" && tx.type !== typeFilter) return false;
      if (!q) return true;
      return `${tx.name} ${tx.categoryLabel} ${tx.note || ""}`.toLowerCase().includes(q);
    });
  }, [transactions, typeFilter, query]);

  const groups = useMemo(() => groupTransactionsByDate(filtered), [filtered]);
  const pendingTx = pendingDelete
    ? transactions.find((tx) => tx.id === pendingDelete) || null
    : null;

  const confirmDelete = () => {
    if (!pendingTx) return;
    deleteTransaction(pendingTx.id);
    toast({
      title: "Transaksi dihapus",
      description: pendingTx.billId
        ? `${pendingTx.name} dihapus dan status tagihannya kembali belum lunas.`
        : `${pendingTx.name} · ${formatRupiah(pendingTx.amount)}`,
      tone: "default",
    });
    setPendingDelete(null);
  };

  const resetFilters = () => {
    setTypeFilter("all");
    setQuery("");
  };

  return (
    <div className="finance-panel">
      <div className="tx-summary" aria-label="Ringkasan arus kas periode ini">
        <div className="tx-stat tx-stat--income">
          <span className="tx-stat__icon">
            <ArrowDownLeft aria-hidden="true" />
          </span>
          <div>
            <p>Pemasukan</p>
            <strong className="tabular">{formatRupiah(totals.income)}</strong>
          </div>
        </div>
        <div className="tx-stat tx-stat--expense">
          <span className="tx-stat__icon">
            <ArrowUpRight aria-hidden="true" />
          </span>
          <div>
            <p>Pengeluaran</p>
            <strong className="tabular">{formatRupiah(totals.expense)}</strong>
          </div>
        </div>
        <div className="tx-stat tx-stat--net">
          <span className="tx-stat__icon">
            <Wallet aria-hidden="true" />
          </span>
          <div>
            <p>Selisih</p>
            <strong className={`tabular${totals.net < 0 ? " is-negative" : ""}`}>
              {formatRupiah(totals.net)}
            </strong>
          </div>
        </div>
      </div>

      <div className="list-toolbar surface-card">
        <div className="list-toolbar__search">
          <Search aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari transaksi..."
            aria-label="Cari transaksi"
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
        {onOpenScan ? (
          <button
            type="button"
            className="btn btn--soft btn--sm list-toolbar__scan"
            onClick={onOpenScan}
            aria-label="Scan struk belanja"
          >
            <ScanLine aria-hidden="true" />
            <span>Scan Struk</span>
          </button>
        ) : null}
        <button
          type="button"
          className="btn btn--primary btn--sm list-toolbar__add"
          onClick={() => onOpenAdd("transaction")}
        >
          <Plus aria-hidden="true" />
          Transaksi
        </button>
      </div>

      <div className="filter-row" role="group" aria-label="Filter jenis transaksi">
        {TYPE_FILTERS.map((filter) => (
          <button
            key={filter.id}
            type="button"
            className={`filter-chip${typeFilter === filter.id ? " is-active" : ""}`}
            onClick={() => setTypeFilter(filter.id)}
            aria-pressed={typeFilter === filter.id}
          >
            {filter.label}
            <span className="filter-chip__count tabular">{counts[filter.id]}</span>
          </button>
        ))}
        <span className="filter-row__spacer" />
        <span className="filter-row__summary">{periodCaption}</span>
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card">
          {transactions.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title="Belum ada transaksi"
              description="Catat pemasukan atau pengeluaran pertamamu di periode ini."
              action={{
                label: "Tambah transaksi",
                icon: Plus,
                onClick: () => onOpenAdd("transaction"),
              }}
            />
          ) : (
            <EmptyState
              icon={Search}
              title="Transaksi tidak ditemukan"
              description="Ubah kata kunci atau tampilkan semua jenis transaksi."
              action={{ label: "Reset filter", icon: X, onClick: resetFilters }}
            />
          )}
        </div>
      ) : (
        <div className="tx-groups">
          {groups.map((group) => (
            <section className="tx-group surface-card" key={group.date} aria-label={`Transaksi ${group.date}`}>
              <h3 className="tx-group__title">{getRelativeDayLabel(group.date, todayKey)}</h3>
              <ul className="tx-list">
                {group.items.map((tx) => {
                  const confirming = pendingDelete === tx.id;
                  const isIncome = tx.type === "income";
                  return (
                    <li
                      key={tx.id}
                      className={`tx-item${confirming ? " is-confirming" : ""}${
                        highlightId === tx.id ? " tx-item--highlight" : ""
                      }`}
                    >
                      <div className="tx-row">
                        <AppIconTile
                          icon={tx.icon || "wallet"}
                          variant={tx.tile || (isIncome ? "soft-green" : "soft-navy")}
                          size="sm"
                        />
                        <div className="tx-row__info">
                          <p className="tx-row__name">{tx.name}</p>
                          <p className="tx-row__meta">
                            {tx.categoryLabel}
                            {tx.note ? ` · ${tx.note}` : ""}
                          </p>
                        </div>
                        <div className="tx-row__amount">
                          <strong
                            className={`tabular${isIncome ? " is-income" : " is-expense"}`}
                          >
                            {formatSignedRupiah(tx.amount, tx.type)}
                          </strong>
                          {isIncome ? (
                            <span className="tx-row__tag tx-row__tag--income">Masuk</span>
                          ) : tx.billId ? (
                            <span className="tx-row__tag">Tagihan</span>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          className="icon-btn tx-row__delete"
                          onClick={() => setPendingDelete(confirming ? null : tx.id)}
                          aria-label={`Hapus transaksi ${tx.name}`}
                          aria-expanded={confirming}
                          title="Hapus transaksi"
                        >
                          <Trash2 aria-hidden="true" />
                        </button>
                      </div>

                      <AnimatePresence initial={false}>
                        {confirming ? (
                          <motion.div
                            className="tx-confirm"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                          >
                            <p>
                              Hapus <strong>{tx.name}</strong> ({formatRupiah(tx.amount)})?
                              {tx.billId ? " Tagihan terkait akan kembali belum lunas." : ""}
                            </p>
                            <div className="tx-confirm__actions">
                              <button
                                type="button"
                                className="btn btn--soft btn--sm"
                                onClick={() => setPendingDelete(null)}
                              >
                                Batal
                              </button>
                              <button
                                type="button"
                                className="btn btn--danger btn--sm"
                                onClick={confirmDelete}
                              >
                                Hapus
                              </button>
                            </div>
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
