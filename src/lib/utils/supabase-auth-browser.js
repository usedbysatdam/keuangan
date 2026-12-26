/**
 * Browser-side Supabase client for auth. Uses cookie storage so server route
 * handlers can read the same session via @supabase/ssr.
 */

import { createBrowserClient } from "@supabase/ssr";

let authClient = null;

export function getSupabaseAuthBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  if (!authClient) {
    authClient = createBrowserClient(url, key);
  }
  return authClient;
}
