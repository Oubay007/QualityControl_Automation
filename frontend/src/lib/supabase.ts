import { createClient } from "@supabase/supabase-js";

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as
  | string
  | undefined)?.trim();

// Don't hard-crash the whole app when the dev keys are missing: keep the UI
// renderable and let Supabase-dependent features surface their own errors.
const usingPlaceholders = !supabaseUrl || !supabaseAnonKey;

if (usingPlaceholders) {
  console.warn(
    "Supabase credentials are not set. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env.local to enable live data.",
  );
}

export const supabase = createClient(
  supabaseUrl ?? "https://your-project.supabase.co",
  supabaseAnonKey ?? "placeholder-anon-key",
);

export const isSupabaseConfigured = !usingPlaceholders;
