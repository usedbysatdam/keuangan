/**
 * Browser-side Supabase client for the demo finance sync.
 * Uses the public (publishable/anon) key; RLS policies allow demo access.
 */
import { createClient } from "@supabase/supabase-js";

let client = null;

export function getSupabaseBrowserClient() {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  client = createClient(url, key);
  return client;
}
