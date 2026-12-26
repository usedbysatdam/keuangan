/**
 * Server-side Supabase Auth helpers for route handlers.
 * Reads the Supabase session from cookies (or a Bearer token) and never
 * exposes service-role credentials to the browser.
 */

import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  return { url, key };
}

export function isSupabaseServerConfigured() {
  const { url, key } = getSupabaseConfig();
  return Boolean(url && key);
}

export async function getSupabaseServerClient() {
  const { url, key } = getSupabaseConfig();
  if (!url || !key) return null;
  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Route handlers can generally set cookies; ignore when called from
          // a context where mutation is not allowed.
        }
      },
    },
  });
}

/**
 * Resolve the authenticated Supabase user from the request session.
 * Supports SSR cookies and an Authorization: Bearer <access_token> header.
 */
export async function getAuthenticatedUser(request) {
  const supabase = await getSupabaseServerClient();
  if (!supabase) return { user: null, supabase: null };

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) return { user, supabase };
  } catch {
    // Fall through to bearer token support.
  }

  const authorization = request?.headers?.get("authorization") || "";
  if (/^bearer\s+/i.test(authorization)) {
    const token = authorization.replace(/^bearer\s+/i, "").trim();
    const { url, key } = getSupabaseConfig();
    if (token && url && key) {
      try {
        const client = createClient(url, key, {
          global: { headers: { Authorization: `Bearer ${token}` } },
        });
        const {
          data: { user },
        } = await client.auth.getUser(token);
        if (user) return { user, supabase: client };
      } catch {
        // Invalid/expired token.
      }
    }
  }

  return { user: null, supabase };
}
