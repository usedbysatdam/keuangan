/**
 * Get unpaid bills for reminder polling.
 * Query: ?chat_id=123456789
 */
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const chat_id = searchParams.get('chat_id');

    if (!chat_id) {
      return new Response(JSON.stringify({ error: 'chat_id required' }), { status: 400 });
    }

    const { data, error } = await supabase
      .from('bills')
      .select('*')
      .eq('chat_id', Number(chat_id))
      .eq('paid', false)
      .order('due_date', { ascending: true });

    if (error) throw error;

    return new Response(JSON.stringify({ ok: true, bills: data || [] }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}
