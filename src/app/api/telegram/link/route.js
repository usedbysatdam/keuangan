/**
 * Link a Telegram chat_id to this installation.
 * Body: { chat_id: number }
 */
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

export async function POST(request) {
  try {
    const { chat_id } = await request.json();
    if (!chat_id) {
      return new Response(JSON.stringify({ error: 'chat_id required' }), { status: 400 });
    }

    const { data, error } = await supabase
      .from('telegram_links')
      .upsert({ chat_id }, { onConflict: 'chat_id' })
      .select()
      .single();

    if (error) throw error;

    return new Response(JSON.stringify({ ok: true, chat_id, data }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}
