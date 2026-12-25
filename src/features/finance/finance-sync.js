/**
 * Supabase sync for the local finance state.
 * Local shape (bills/transactions objects) is stored verbatim in `data` jsonb;
 * bills also expose name/amount/due_date/paid columns for reminder queries.
 */
import { getSupabaseBrowserClient } from "@/lib/utils/supabase-client";

export async function getLinkedChatId() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return null;
  try {
    const { data } = await supabase.from("telegram_links").select("chat_id").limit(1);
    return data && data.length ? data[0].chat_id : null;
  } catch {
    return null;
  }
}

export async function pullRemoteFinance() {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return null;
  try {
    const [billsRes, transactionsRes] = await Promise.all([
      supabase.from("bills").select("id, data"),
      supabase.from("transactions").select("id, data"),
    ]);
    if (billsRes.error || transactionsRes.error) return null;
    const bills = (billsRes.data || [])
      .map((row) => (row.data ? { ...row.data, id: row.id } : null))
      .filter(Boolean);
    const transactions = (transactionsRes.data || [])
      .map((row) => (row.data ? { ...row.data, id: row.id } : null))
      .filter(Boolean);
    return { bills, transactions };
  } catch {
    return null;
  }
}

export async function pushLocalFinance(state, chatId) {
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return;
  try {
    const billRows = state.bills.map((bill) => ({
      id: bill.id,
      chat_id: chatId ?? null,
      name: bill.name,
      amount: bill.amount,
      due_date: bill.dueDate,
      paid: Boolean(bill.paid),
      data: bill,
    }));
    const transactionRows = state.transactions.map((tx) => ({
      id: tx.id,
      chat_id: chatId ?? null,
      data: tx,
    }));
    if (chatId) {
      const { error: billDelError } = await supabase
        .from("bills")
        .delete()
        .eq("chat_id", chatId);
      if (billDelError) throw billDelError;
      const { error: txDelError } = await supabase
        .from("transactions")
        .delete()
        .eq("chat_id", chatId);
      if (txDelError) throw txDelError;
    }
    if (billRows.length) {
      const { error } = await supabase.from("bills").upsert(billRows, { onConflict: "id" });
      if (error) throw error;
    }
    if (transactionRows.length) {
      const { error } = await supabase
        .from("transactions")
        .upsert(transactionRows, { onConflict: "id" });
      if (error) throw error;
    }
  } catch {
    // Offline or schema missing; local state still works.
  }
}

/**
 * Merge remote rows into local state. Local rows win on id conflicts
 * (user edits take priority); unknown remote rows are appended.
 * Returns the previous state object when nothing changed.
 */
export function mergeFinanceState(prev, remote) {
  if (!remote) return prev;

  let billsChanged = false;
  const billIds = new Set(prev.bills.map((bill) => bill.id));
  const newBills = remote.bills.filter((bill) => !billIds.has(bill.id));
  if (newBills.length) billsChanged = true;

  let transactionsChanged = false;
  const txIds = new Set(prev.transactions.map((tx) => tx.id));
  const newTransactions = remote.transactions.filter((tx) => !txIds.has(tx.id));
  if (newTransactions.length) transactionsChanged = true;

  if (!billsChanged && !transactionsChanged) return prev;

  const next = { ...prev };
  if (billsChanged) next.bills = [...newBills, ...prev.bills];
  if (transactionsChanged) {
    const merged = [...newTransactions, ...prev.transactions];
    merged.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    next.transactions = merged;
  }
  return next;
}
