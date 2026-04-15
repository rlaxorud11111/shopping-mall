import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";

let cachedClient: SupabaseClient | null = null;
let hasLoggedConfigError = false;

const SERVER_AUTH_COOKIE_NAME = "sb-ssr-auth-token";

function isLatin1String(value: string) {
  for (let index = 0; index < value.length; index += 1) {
    if (value.charCodeAt(index) > 255) {
      return false;
    }
  }

  return true;
}

export function syncServerAuthCookie(session: Session | null) {
  if (typeof document === "undefined") return;

  if (!session) {
    document.cookie = `${SERVER_AUTH_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax`;
    return;
  }

  const cookieValue = encodeURIComponent(
    JSON.stringify({
      access_token: session.access_token,
      refresh_token: session.refresh_token,
    }),
  );

  const nowInSeconds = Math.floor(Date.now() / 1000);
  const maxAge = session.expires_at ? Math.max(1, session.expires_at - nowInSeconds) : 60 * 60 * 24 * 7;

  document.cookie = `${SERVER_AUTH_COOKIE_NAME}=${cookieValue}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
}

export function clearServerAuthCookie() {
  syncServerAuthCookie(null);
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