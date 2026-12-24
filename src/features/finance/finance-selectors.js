import {
  resolveBillType,
  resolveTransactionCategory,
  BUDGET_ORDER,
  BUDGET_TONE,
  TRANSACTION_CATEGORIES,
} from "./finance-data";

export const SORT_OPTIONS = [
  { value: "due-asc", label: "Jatuh tempo terdekat" },
  { value: "due-desc", label: "Jatuh tempo terjauh" },
  { value: "amount-desc", label: "Nominal tertinggi" },
  { value: "amount-asc", label: "Nominal terendah" },
  { value: "name-asc", label: "Nama A–Z" },
];

export function isBillInView(bill, { mode, period, weekRange }) {
  if (mode === "week") {
    return Boolean(weekRange) && bill.dueDate >= weekRange.start && bill.dueDate <= weekRange.end;
  }
  return bill.period === period;
}

export function isTransactionInView(transaction, { mode, period, weekRange }) {
  if (mode === "week") {
    return (
      Boolean(weekRange) &&
      transaction.date >= weekRange.start &&
      transaction.date <= weekRange.end
    );
  }
  return transaction.date.slice(0, 7) === period;
}

export function sortBills(bills, sort = "due-asc") {
  const list = [...bills];
  const byUnpaidFirst = (a, b) => Number(a.paid) - Number(b.paid);

  list.sort((a, b) => {
    const paidOrder = byUnpaidFirst(a, b);
    if (paidOrder !== 0) return paidOrder;

    switch (sort) {
      case "due-desc":
        return b.dueDate.localeCompare(a.dueDate);
      case "amount-desc":
        return b.amount - a.amount;
      case "amount-asc":
        return a.amount - b.amount;
      case "name-asc":
        return a.name.localeCompare(b.name, "id");
      case "due-asc":
      default:
        return a.dueDate.localeCompare(b.dueDate);
    }
  });

  return list;
}

export function selectBills(state, view, { status = "all", sort = "due-asc" } = {}) {
  const filtered = state.bills.filter((bill) => {
    if (!isBillInView(bill, view)) return false;
    if (status === "unpaid") return !bill.paid;
    if (status === "paid") return bill.paid;
    return true;
  });
  return sortBills(filtered, sort);
}

export function summarizeBills(bills) {
  const total = bills.reduce((sum, bill) => sum + Number(bill.amount || 0), 0);
  const paid = bills
    .filter((bill) => bill.paid)
    .reduce((sum, bill) => sum + Number(bill.amount || 0), 0);
  const remaining = Math.max(total - paid, 0);
  const percentPaid = total > 0 ? Math.round((paid / total) * 100) : 0;
  const paidCount = bills.filter((bill) => bill.paid).length;
  const unpaidCount = bills.length - paidCount;

  return {
    total,
    paid,
    remaining,
    percentPaid,
    paidCount,
    unpaidCount,
    count: bills.length,
  };
}

export function selectTransactions(state, view, { type = "all" } = {}) {
  return state.transactions
    .filter((tx) => {
      if (!isTransactionInView(tx, view)) return false;
      if (type === "expense") return tx.type === "expense";
      if (type === "income") return tx.type === "income";
      return true;
    })
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function summarizeCashflow(transactions) {
  let income = 0;
  let expense = 0;
  for (const tx of transactions) {
    if (tx.type === "income") income += Number(tx.amount || 0);
    else expense += Number(tx.amount || 0);
  }
  return { income, expense, net: income - expense };
}

export function groupTransactionsByDate(transactions) {
  const groups = [];
  for (const tx of transactions) {
    const last = groups[groups.length - 1];
    if (last && last.date === tx.date) {
      last.items.push(tx);
    } else {
      groups.push({ date: tx.date, items: [tx] });
    }
  }
  return groups;
}

export function enrichTransaction(tx) {
  const billType = resolveBillType(tx.billTypeId);
  const category = resolveTransactionCategory(tx.categoryId);
  return {
    ...tx,
    icon: tx.icon || (tx.billTypeId ? billType.icon : category.icon),
    tile: tx.tile || (tx.billTypeId ? billType.iconVariant : category.tile),
    categoryLabel: tx.categoryLabel || category.label,
  };
}

export function selectUpcomingBills(state, { todayKey, limit = 3, excludeIds = [] } = {}) {
  const excluded = new Set(excludeIds);
  return state.bills
    .filter((bill) => !bill.paid && !excluded.has(bill.id))
    .sort((a, b) => {
      const aOverdue = a.dueDate < todayKey;
      const bOverdue = b.dueDate < todayKey;
      if (aOverdue !== bOverdue) return aOverdue ? 1 : -1;
      return a.dueDate.localeCompare(b.dueDate);
    })
    .slice(0, limit);
}

export function getMonthTransactions(transactions, monthKey) {
  return transactions.filter((tx) => tx.date.slice(0, 7) === monthKey);
}

export function getBudgetRows(budgets, transactions, monthKey) {
  const monthTx = getMonthTransactions(transactions, monthKey);
  const spentByCategory = new Map();
  for (const tx of monthTx) {
    if (tx.type !== "expense") continue;
    spentByCategory.set(
      tx.categoryId,
      (spentByCategory.get(tx.categoryId) || 0) + Number(tx.amount || 0)
    );
  }

  return budgets
    .map((budget) => {
      const category = resolveTransactionCategory(budget.categoryId);
      const spent = spentByCategory.get(budget.categoryId) || 0;
      const amount = Number(budget.amount || 0);
      const remaining = amount - spent;
      const percent = amount > 0 ? Math.round((spent / amount) * 100) : 0;
      return {
        ...budget,
        label: category.label,
        icon: category.icon,
        tile: category.tile,
        tone: BUDGET_TONE[budget.categoryId] || "navy",
        spent,
        remaining,
        percent,
        over: spent > amount,
      };
    })
    .sort((a, b) => {
      const aIndex = BUDGET_ORDER.indexOf(a.categoryId);
      const bIndex = BUDGET_ORDER.indexOf(b.categoryId);
      return (aIndex === -1 ? 99 : aIndex) - (bIndex === -1 ? 99 : bIndex);
    });
}

export function summarizeBudgets(rows) {
  const total = rows.reduce((sum, row) => sum + row.amount, 0);
  const spent = rows.reduce((sum, row) => sum + row.spent, 0);
  const remaining = total - spent;
  const percent = total > 0 ? Math.round((spent / total) * 100) : 0;
  const overCount = rows.filter((row) => row.over).length;
  return { total, spent, remaining, percent, overCount };
}

export function getSpendingByCategory(transactions, monthKey) {
  const monthTx = getMonthTransactions(transactions, monthKey);
  const total = monthTx
    .filter((tx) => tx.type === "expense")
    .reduce((sum, tx) => sum + Number(tx.amount || 0), 0);

  const map = new Map();
  for (const tx of monthTx) {
    if (tx.type !== "expense") continue;
    const categoryId = tx.categoryId || "lainnya";
    const category = resolveTransactionCategory(categoryId);
    const current = map.get(categoryId) || {
      categoryId,
      label: category.label,
      icon: category.icon,
      tile: category.tile,
      tone: category.tone,
      amount: 0,
    };
    current.amount += Number(tx.amount || 0);
    map.set(categoryId, current);
  }

  return {
    total,
    rows: [...map.values()]
      .map((row) => ({
        ...row,
        percent: total > 0 ? Math.round((row.amount / total) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount),
  };
}

export function getWeeklyCashflow(transactions, monthKey) {
  const buckets = [
    { label: "Mgg 1", income: 0, expense: 0 },
    { label: "Mgg 2", income: 0, expense: 0 },
    { label: "Mgg 3", income: 0, expense: 0 },
    { label: "Mgg 4", income: 0, expense: 0 },
  ];
  const monthTx = getMonthTransactions(transactions, monthKey);
  for (const tx of monthTx) {
    const day = Number(tx.date.slice(8, 10));
    const index = Math.min(3, Math.floor((day - 1) / 7));
    if (tx.type === "income") buckets[index].income += Number(tx.amount || 0);
    else buckets[index].expense += Number(tx.amount || 0);
  }
  const max = Math.max(1, ...buckets.flatMap((bucket) => [bucket.income, bucket.expense]));
  return buckets.map((bucket) => ({
    ...bucket,
    incomeHeight: Math.round((bucket.income / max) * 100),
    expenseHeight: Math.round((bucket.expense / max) * 100),
  }));
}

export function getIncomeCategoryOptions() {
  return TRANSACTION_CATEGORIES;
}
