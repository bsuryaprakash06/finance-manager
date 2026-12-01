import { createClient, SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase client (for Route Handlers & Server Actions).
 * Reads SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY / SUPABASE_ANON_KEY
 * strictly on the server so no Supabase keys are ever exposed in the client bundle.
 */
export function createServerSupabaseClient(useAnonKey: boolean = false): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = useAnonKey
    ? process.env.SUPABASE_ANON_KEY
    : process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

  if (!url || !key || url.includes("your-project-id")) {
    return null;
  }

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function isServerSupabaseConfigured(): boolean {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  return Boolean(url && key && !url.includes("your-project-id"));
}
