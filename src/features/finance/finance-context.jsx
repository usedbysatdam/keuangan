"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createId } from "@/lib/utils/id";
import { toDateKey } from "@/lib/utils/date";
import {
  BILL_TYPES,
  TRANSACTION_CATEGORIES,
  resolveBillType,
  resolveTransactionCategory,
} from "./finance-data";
import { createInitialFinanceState } from "./finance-seed";
import {
  mergeFinanceState,
  pullRemoteFinance,
  pushLocalFinance,
  getLinkedChatId,
} from "./finance-sync";

const STORAGE_KEY = "educrazy.finance.v1";
const FinanceContext = createContext(null);

function isValidState(value) {
  return (
    value &&
    typeof value === "object" &&
    Array.isArray(value.bills) &&
    Array.isArray(value.transactions) &&
    Array.isArray(value.budgets)
  );
}

function buildBillTransaction(bill, date, transactionId) {
  return {
    id: transactionId,
    name: bill.name,
    amount: bill.amount,
    type: "expense",
    categoryId: bill.categoryId,
    categoryLabel: bill.category,
    icon: bill.icon,
    tile: bill.iconVariant,
    date,
    note: "Pembayaran tagihan",
    billId: bill.id,
  };
}

const SEED_ICON_UPGRADES = {
  bill_bpjs: { icon: "brand-bpjs", iconVariant: "white-green" },
  bill_netflix: { icon: "brand-netflix", iconVariant: "black-red" },
  bill_xl: { icon: "brand-xl", iconVariant: "white-blue" },
  bill_indihome: { icon: "brand-indihome", iconVariant: "coral" },
  bill_pln: { icon: "brand-pln", iconVariant: "blue" },
  bill_canva: { icon: "brand-canva", iconVariant: "teal" },
  bill_apple: { icon: "brand-apple", iconVariant: "black-white" },
  bill_gas: { icon: "house", iconVariant: "dark-blue" },
};

function migrateSavedState(saved) {
  if (!saved || saved.version === 2) return saved;
  return {
    ...saved,
    version: 2,
    bills: saved.bills.map((bill) => {
      if (bill.id === "bill_telkom") {
        return {
          ...bill,
          id: "bill_telur",
          name: "Telur 1 Kg",
          typeId: "rumah",
          category: "Rumah Tangga",
          tone: "charcoal",
          icon: "house",
          iconVariant: "dark-blue",
        };
      }
      const upgrade = SEED_ICON_UPGRADES[bill.id];
      return upgrade ? { ...bill, ...upgrade } : bill;
    }),
  };
}

export function FinanceProvider({ children, initialState, todayKey }) {
  const [state, setState] = useState(initialState);
  const [hydrated, setHydrated] = useState(false);
  const today = todayKey || toDateKey();
  const [synced, setSynced] = useState(false);
  const pushTimer = useRef(null);

  // Restore local state after mount. Server HTML always uses fresh seed data.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        // localStorage only exists after mount, so this post-hydration sync is intentional.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (isValidState(saved)) setState(migrateSavedState(saved));
      }
    } catch {
      // Ignore corrupt/unavailable storage and continue with fresh seed data.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage can be unavailable in private mode; in-memory state still works.
    }
  }, [state, hydrated]);

  // Pull remote rows after mount (one-time). Local edits win on id conflicts;
  // rows only on Supabase (e.g. from Telegram bot) are appended.
  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    (async () => {
      const remote = await pullRemoteFinance();
      if (!remote || cancelled) {
        setSynced(true);
        return;
      }
      setState((prev) => mergeFinanceState(prev, remote));
      setSynced(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrated]);

  // Poll for new remote rows so bot-captured transactions show live.
  useEffect(() => {
    if (!synced) return;
    const interval = window.setInterval(async () => {
      const remote = await pullRemoteFinance();
      if (!remote) return;
      setState((prev) => mergeFinanceState(prev, remote));
    }, 20000);
    return () => window.clearInterval(interval);
  }, [synced]);

  // Debounced push on every local change so Telegram reminders stay fresh.
  useEffect(() => {
    if (!hydrated || !synced) return;
    if (pushTimer.current) window.clearTimeout(pushTimer.current);
    pushTimer.current = window.setTimeout(async () => {
      const chatId = await getLinkedChatId();
      await pushLocalFinance(state, chatId);
    }, 1500);
    return () => {
      if (pushTimer.current) window.clearTimeout(pushTimer.current);
    };
  }, [state, hydrated, synced]);

  const addTransaction = useCallback((input) => {
    const type = input.type === "income" ? "income" : "expense";
    const categoryId = input.categoryId || (type === "income" ? "pemasukan" : "lainnya");
    const category = resolveTransactionCategory(categoryId);
    const transaction = {
      id: createId("tx"),
      name: String(input.name || "").trim(),
      amount: Math.round(Number(input.amount)),
      type,
      categoryId,
      categoryLabel: input.categoryLabel || category.label,
      icon: input.icon || category.icon,
      tile: input.tile || category.tile,
      date: input.date || today,
      note: String(input.note || "").trim(),
    };

    setState((prev) => ({
      ...prev,
      transactions: [transaction, ...prev.transactions],
    }));
    return transaction;
  }, [today]);

  // Insert a transaction that was already persisted by the server (receipt
  // scanner RPC) without inventing a new id, so local state matches the DB row.
  const adoptServerTransaction = useCallback((input) => {
    if (!input || typeof input !== "object" || !input.id) return null;
    const amount = Number(input.amount);
    if (!Number.isFinite(amount) || amount <= 0) return null;
    const categoryId = TRANSACTION_CATEGORIES[input.categoryId]
      ? input.categoryId
      : "lainnya";
    const category = resolveTransactionCategory(categoryId);
    const transaction = {
      id: String(input.id),
      name: String(input.name || input.merchantName || "Struk").trim(),
      amount,
      type: input.type === "income" ? "income" : "expense",
      categoryId,
      categoryLabel: input.categoryLabel || category.label,
      icon: input.icon || category.icon,
      tile: input.tile || category.tile,
      date: input.date || today,
      note: String(input.note || "").trim(),
      ...(input.receiptScanId ? { receiptScanId: input.receiptScanId } : {}),
      ...(input.merchantName ? { merchantName: input.merchantName } : {}),
      ...(input.receiptNumber ? { receiptNumber: input.receiptNumber } : {}),
      ...(input.paymentMethod ? { paymentMethod: input.paymentMethod } : {}),
    };

    setState((prev) => {
      const exists = prev.transactions.some((tx) => tx.id === transaction.id);
      const transactions = exists
        ? prev.transactions.map((tx) =>
            tx.id === transaction.id ? { ...tx, ...transaction } : tx
          )
        : [transaction, ...prev.transactions];
      return { ...prev, transactions };
    });
    return transaction;
  }, [today]);

  const deleteTransaction = useCallback((transactionId) => {
    setState((prev) => {
      const target = prev.transactions.find((tx) => tx.id === transactionId);
      if (!target) return prev;
      return {
        ...prev,
        transactions: prev.transactions.filter((tx) => tx.id !== transactionId),
        bills: target.billId
          ? prev.bills.map((bill) =>
              bill.id === target.billId
                ? { ...bill, paid: false, paidAt: null, transactionId: null }
                : bill
            )
          : prev.bills,
      };
    });
  }, []);

  const deleteBill = useCallback((billId) => {
    setState((prev) => ({
      ...prev,
      bills: prev.bills.filter((bill) => bill.id !== billId),
      transactions: prev.transactions.filter((tx) => tx.billId !== billId),
    }));
  }, []);

  const toggleBillPaid = useCallback((billId) => {
    setState((prev) => {
      const bill = prev.bills.find((item) => item.id === billId);
      if (!bill) return prev;

      if (bill.paid) {
        return {
          ...prev,
          bills: prev.bills.map((item) =>
            item.id === billId
              ? { ...item, paid: false, paidAt: null, transactionId: null }
              : item
          ),
          transactions: prev.transactions.filter(
            (tx) => tx.billId !== billId && tx.id !== bill.transactionId
          ),
        };
      }

      const transaction = buildBillTransaction(bill, today, createId("tx"));
      return {
        ...prev,
        bills: prev.bills.map((item) =>
          item.id === billId
            ? { ...item, paid: true, paidAt: today, transactionId: transaction.id }
            : item
        ),
        transactions: [transaction, ...prev.transactions],
      };
    });
  }, [today]);

  const addBill = useCallback((input) => {
    const type = BILL_TYPES[input.typeId] || BILL_TYPES.lainnya;
    const billId = createId("bill");
    const paid = Boolean(input.paid);
    const transactionId = paid ? createId("tx") : null;

    const bill = {
      id: billId,
      name: String(input.name || "").trim(),
      typeId: input.typeId || "lainnya",
      category: input.category || type.label,
      categoryId: type.budgetId,
      amount: Math.round(Number(input.amount)),
      dueDate: input.dueDate || today,
      period: input.period || (input.dueDate || today).slice(0, 7),
      frequency: input.frequency || "monthly",
      paid,
      paidAt: paid ? today : null,
      tone: input.tone || type.tone,
      icon: input.icon || type.icon,
      iconVariant: input.iconVariant || type.iconVariant,
      note: String(input.note || "").trim(),
      transactionId,
    };

    setState((prev) => {
      const transaction = paid
        ? buildBillTransaction(bill, today, transactionId)
        : null;
      const next = {
        ...prev,
        bills: [bill, ...prev.bills],
      };
      if (transaction) next.transactions = [transaction, ...prev.transactions];
      return next;
    });

    return bill;
  }, [today]);

  const updateBudget = useCallback((categoryId, amount) => {
    const category = resolveTransactionCategory(categoryId);
    if (category.budgetable === false) return;
    const numeric = Math.round(Number(amount));
    if (!Number.isFinite(numeric) || numeric <= 0) return;
    setState((prev) => {
      const exists = prev.budgets.some((budget) => budget.categoryId === categoryId);
      return {
        ...prev,
        budgets: exists
          ? prev.budgets.map((budget) =>
              budget.categoryId === categoryId ? { ...budget, amount: numeric } : budget
            )
          : [...prev.budgets, { id: createId("budget"), categoryId, amount: numeric }],
      };
    });
  }, []);

  const resetDemoData = useCallback(() => {
    setState(createInitialFinanceState(today));
  }, [today]);

  const value = useMemo(
    () => ({
      ...state,
      todayKey: today,
      hydrated,
      addTransaction,
      adoptServerTransaction,
      deleteTransaction,
      deleteBill,
      toggleBillPaid,
      addBill,
      updateBudget,
      resetDemoData,
    }),
    [
      state,
      today,
      hydrated,
      addTransaction,
      adoptServerTransaction,
      deleteTransaction,
      deleteBill,
      toggleBillPaid,
      addBill,
      updateBudget,
      resetDemoData,
    ]
  );

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance() {
  const context = useContext(FinanceContext);
  if (!context) {
    throw new Error("useFinance must be used inside FinanceProvider");
  }
  return context;
}

export { STORAGE_KEY as FINANCE_STORAGE_KEY };
