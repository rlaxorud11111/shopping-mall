import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cachedClient: SupabaseClient | null = null;
let hasLoggedConfigError = false;

function isLatin1String(value: string) {
  for (let index = 0; index < value.length; index += 1) {
    if (value.charCodeAt(index) > 255) {
      return false;
    }
  }

  return true;
}

export function getSupabaseClient() {
  if (cachedClient) return cachedClient;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  if (!isLatin1String(supabaseUrl) || !isLatin1String(supabaseAnonKey)) {
    if (!hasLoggedConfigError) {
      console.error("Invalid Supabase env: URL or ANON KEY contains non ISO-8859-1 characters.");
      hasLoggedConfigError = true;
    }

    return null;
  }

  cachedClient = createClient(supabaseUrl, supabaseAnonKey);
  return cachedClient;
}