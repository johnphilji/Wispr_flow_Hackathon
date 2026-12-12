/**
 * supabaseServer.ts – Request-scoped Supabase client factory for Next.js server contexts
 * (Server Components, Route Handlers, Server Actions).
 *
 * Uses only the public URL and publishable/anon key (never service_role).
 * Returns null safely when cloud credentials are not configured.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { readCloudConfig } from "./supabase";

export function createServerSupabaseClient(): SupabaseClient | null {
  const config = readCloudConfig();
  if (!config) return null;

  return createClient(config.url, config.key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
