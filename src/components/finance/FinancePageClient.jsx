"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useFinance } from "@/features/finance/finance-context";
import {
  selectBills,
  selectTransactions,
  summarizeBills,
} from "@/features/finance/finance-selectors";
import {
  formatMonthKey,
  getMonthKey,
  getWeekRange,
  shiftMonthKey,
} from "@/lib/utils/date";
import { formatRupiah } from "@/lib/utils/currency";
import { useToast } from "@/components/shared/Toast";
import FinanceHeader from "./FinanceHeader";
import FinanceTabs from "./FinanceTabs";
import OverviewPanel from "./OverviewPanel";
import TransactionsPanel from "./TransactionsPanel";
import BillsPanel from "./BillsPanel";
import BudgetsPanel from "./BudgetsPanel";
import ReportsPanel from "./ReportsPanel";
import FinanceAside from "./FinanceAside";
import FloatingDock from "./FloatingDock";
import AddEntryModal from "./AddEntryModal";
import CalendarModal from "./CalendarModal";
import ReceiptScanner from "@/features/finance/receipt-scanner/components/ReceiptScanner";

export default function FinancePageClient() {
  const finance = useFinance();
  const { toast } = useToast();
  const { todayKey, toggleBillPaid, deleteBill, adoptServerTransaction } = finance;

  const [activeTab, setActiveTab] = useState("overview");
  const [periodMode, setPeriodMode] = useState("month");
  const [period, setPeriod] = useState(() => getMonthKey(todayKey));
  const [weekOffset, setWeekOffset] = useState(0);
  const [sort, setSort] = useState("due-asc");
  const [statusFilter, setStatusFilter] = useState("all");
  const [compact, setCompact] = useState(false);
  const [amountsHidden, setAmountsHidden] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [addInitialMode, setAddInitialMode] = useState("transaction");
  const [scanOpen, setScanOpen] = useState(false);
  const [lastSavedReceiptId, setLastSavedReceiptId] = useState(null);

  const weekRange = useMemo(
    () => getWeekRange(todayKey, weekOffset),
    [todayKey, weekOffset]
  );

  const view = useMemo(
    () => ({
      mode: periodMode,
      period,
      weekRange: periodMode === "week" ? weekRange : null,
    }),
    [periodMode, period, weekRange]
  );

  const allViewBills = useMemo(
    () => selectBills(finance, view, { status: "all", sort }),
    [finance, view, sort]
  );
  const summary = useMemo(() => summarizeBills(allViewBills), [allViewBills]);
  const statusBills = useMemo(
    () => selectBills(finance, view, { status: statusFilter, sort }),
    [finance, view, statusFilter, sort]
  );
  const viewTransactions = useMemo(() => selectTransactions(finance, view), [finance, view]);

  const selectedMonth = periodMode === "month" ? period : weekRange.monthKey;
  const periodCaption =
    periodMode === "month" ? formatMonthKey(period, { long: true }) : weekRange.label;
  const periodTitle =
    periodMode === "month"
      ? formatMonthKey(period)
      : weekOffset === 0
        ? "Minggu ini"
        : weekRange.label;

  const handleShift = (delta) => {
    if (periodMode === "month") {
      setPeriod((current) => shiftMonthKey(current, delta));
      setStatusFilter("all");
    } else {
      setWeekOffset((current) => current + delta);
      setStatusFilter("all");
    }
  };

  const handleMonthChange = (value) => {
    if (!/^\d{4}-\d{2}$/.test(value)) return;
    setPeriod(value);
    setStatusFilter("all");
  };

  const handleModeChange = (nextMode) => {
    if (nextMode !== "month" && nextMode !== "week") return;
    if (nextMode === "month" && periodMode === "week") {
      setPeriod(weekRange.monthKey);
    }
    if (nextMode === "week") setWeekOffset(0);
    setPeriodMode(nextMode);
    setStatusFilter("all");
  };

  const handleTogglePaid = (bill) => {
    const wasPaid = bill.paid;
    toggleBillPaid(bill.id);
    toast({
      tone: wasPaid ? "default" : "success",
      title: wasPaid ? "Status lunas dibatalkan" : "Tagihan ditandai lunas",
      description: wasPaid
        ? `${bill.name} kembali ke daftar belum lunas.`
        : `${bill.name} · ${formatRupiah(bill.amount)} tercatat sebagai pengeluaran.`,
    });
  };
  
  const handleDeleteBill = (bill) => {
    if (window.confirm(`Hapus tagihan ${bill.name}?`)) {
      deleteBill(bill);
      toast({
        tone: "error",
        title: "Tagihan dihapus",
        description: `${bill.name} berhasil dihapus`,
      });
    }
  };

  const openAdd = (mode = "transaction") => {
    setAddInitialMode(mode === "bill" || mode === "chat" ? mode : "transaction");
    setAddOpen(true);
  };

  const goToTab = (tab) => {
    setActiveTab(tab);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.requestAnimationFrame(() => {
      document.getElementById("finance-page-top")?.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });
    });
  };

  const openScan = () => {
    setAddOpen(false);
    setLastSavedReceiptId(null);
    setScanOpen(true);
  };

  const handleReceiptSaved = (transaction) => {
    if (!transaction) return;
    const adopted = adoptServerTransaction(transaction);
    if (adopted) setLastSavedReceiptId(adopted.id);
  };

  const handleViewReceiptTransaction = (transactionRef) => {
    const transactionId =
      typeof transactionRef === "string" ? transactionRef : transactionRef?.id;
    if (!transactionId) {
      setScanOpen(false);
      return;
    }
    const inlineDate =
      typeof transactionRef === "object" && typeof transactionRef?.date === "string"
        ? transactionRef.date
        : "";
    const saved = finance.transactions.find((tx) => tx.id === transactionId);
    const date = inlineDate || saved?.date || "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setPeriodMode("month");
      setWeekOffset(0);
      setPeriod(date.slice(0, 7));
    }
    setLastSavedReceiptId(transactionId);
    setScanOpen(false);
    goToTab("transactions");
  };

  return (
    <div className="finance-page" id="finance-page-top">
      <FinanceHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        mode={periodMode}
        periodTitle={periodTitle}
        weekHint={weekRange.label}
        monthValue={period}
        onMonthChange={handleMonthChange}
        onShift={handleShift}
        onModeChange={handleModeChange}
        sort={sort}
        onSortChange={setSort}
        compact={compact}
        onToggleCompact={() => setCompact((value) => !value)}
        onOpenCalendar={() => setCalendarOpen(true)}
      />

      <FinanceTabs activeTab={activeTab} onChange={setActiveTab} />

      <div className="finance-layout">
        <div className="finance-primary">
          <motion.div
            key={activeTab}
            id={`finance-panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`finance-tab-${activeTab}`}
            initial={{ opacity: 0, y: 7 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          >
            {activeTab === "overview" ? (
              <OverviewPanel
                summary={summary}
                bills={allViewBills}
                todayKey={todayKey}
                compact={compact}
                hidden={amountsHidden}
                onToggleHidden={() => setAmountsHidden((value) => !value)}
                onTogglePaid={handleTogglePaid}
                onOpenAdd={openAdd}
                onOpenScan={openScan}
                onOpenCalendar={() => setCalendarOpen(true)}
                periodCaption={periodCaption}
              />
            ) : null}

            {activeTab === "transactions" ? (
              <TransactionsPanel
                transactions={viewTransactions}
                todayKey={todayKey}
                onOpenAdd={openAdd}
                onOpenScan={openScan}
                highlightId={lastSavedReceiptId}
                periodCaption={periodCaption}
              />
            ) : null}

            {activeTab === "bills" ? (
              <BillsPanel
                bills={statusBills}
                summary={summary}
                statusFilter={statusFilter}
                onStatusChange={setStatusFilter}
                todayKey={todayKey}
                compact={compact}
                onTogglePaid={handleTogglePaid}
                onOpenAdd={openAdd}
                onDeleteBill={handleDeleteBill}
              />
            ) : null}

            {activeTab === "budgets" ? <BudgetsPanel monthKey={selectedMonth} /> : null}

            {activeTab === "reports" ? <ReportsPanel monthKey={selectedMonth} /> : null}
          </motion.div>
        </div>

        <FinanceAside
          selectedMonth={selectedMonth}
          onOpenCalendar={() => setCalendarOpen(true)}
          onGoTab={goToTab}
        />
      </div>

      <FloatingDock
        compact={compact}
        onOpenCalendar={() => setCalendarOpen(true)}
        onOpenScan={openScan}
        onAdd={(mode) => openAdd(mode)}
        onToggleCompact={() => setCompact((value) => !value)}
        onGoTab={goToTab}
      />

      <AddEntryModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        initialMode={addInitialMode}
        period={selectedMonth}
        onOpenScan={openScan}
      />

      <ReceiptScanner
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        onSaved={handleReceiptSaved}
        onViewTransaction={handleViewReceiptTransaction}
      />

      <CalendarModal
        open={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        bills={allViewBills}
        calendarMonth={selectedMonth}
      />
    </div>
  );
}
