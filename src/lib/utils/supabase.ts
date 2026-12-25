import { createBrowserClient } from "@supabase/ssr";

export const createSupabaseClient = (headers = {}) => {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { global: { headers } },
  );
};
