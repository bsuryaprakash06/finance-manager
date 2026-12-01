import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Browser-side direct Supabase access is intentionally disabled so
 * SUPABASE_URL and SUPABASE_ANON_KEY are never exposed in client bundles.
 * All database and authentication operations route through authenticated
 * Next.js server API handlers (/api/*).
 */
export function getSupabaseClient(): SupabaseClient | null {
  return null;
}

export const isSupabaseConfigured = (): boolean => false;
