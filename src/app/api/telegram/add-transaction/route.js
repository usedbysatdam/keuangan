/**
 * Add a transaction from the Telegram bot.
 * Body: { chat_id, name, amount, type, categoryId, date, note }
 * Stores the local finance shape in `data` jsonb so the app can render it.
 */
import { createClient } from "@supabase/supabase-js";
import { TRANSACTION_CATEGORIES } from "@/features/finance/finance-data";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      chat_id,
      name,
      amount,
      type = "expense",
      categoryId = "lainnya",
      categoryLabel,
      date,
      note,
    } = body;

    if (!chat_id || !name || !amount) {
      return new Response(JSON.stringify({ error: "chat_id, name, amount required" }), {
        status: 400,
      });
    }

    const category = TRANSACTION_CATEGORIES[categoryId] || TRANSACTION_CATEGORIES.lainnya;
    const transactionId =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `tx_bot_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const transaction = {
      id: transactionId,
      name: String(name).trim(),
      amount: Math.round(Number(amount)),
      type,
      categoryId,
      categoryLabel: categoryLabel || category.label,
      icon: category.icon,
      tile: category.tile,
      date: date || new Date().toISOString().slice(0, 10),
      note: String(note || "").trim(),
      billId: null,
    };

    const { data, error } = await supabase
      .from("transactions")
      .insert([{ id: transactionId, chat_id, data: transaction }])
      .select("id")
      .single();

    if (error) throw error;

    return new Response(JSON.stringify({ ok: true, data: transaction }), { status: 201 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}
