import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
// Accepts the new publishable key (sb_publishable_…) or the legacy anon key.
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

/** True when real Supabase credentials are configured (otherwise the app runs in local demo mode). */
export const isSupabaseConfigured =
  /^https:\/\/.+\.supabase\.co/.test(url) && key.length > 20 && !url.includes("YOUR-PROJECT");

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!client) client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}
