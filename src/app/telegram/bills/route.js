/**
 * Get unpaid bills for reminder polling.
 * Optional query: ?chat_id=123456789 — omit to return all unpaid bills.
 */
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const chat_id = searchParams.get("chat_id");

    let query = supabase.from("bills").select("id, chat_id, name, amount, due_date").eq("paid", false);
    if (chat_id) query = query.eq("chat_id", Number(chat_id));

    const { data, error } = await query.order("due_date", { ascending: true });

    if (error) throw error;

    return new Response(JSON.stringify({ ok: true, bills: data || [] }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}
