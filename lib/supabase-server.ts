import "server-only";

import { cookies } from "next/headers";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type CookieSession = {
  accessToken: string;
  refreshToken: string;
};

function isLatin1String(value: string) {
  for (let index = 0; index < value.length; index += 1) {
    if (value.charCodeAt(index) > 255) {
      return false;
    }
  }

  return true;
}

function getSupabaseEnv() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  if (!isLatin1String(supabaseUrl) || !isLatin1String(supabaseAnonKey)) {
    return null;
  }

  return { supabaseUrl, supabaseAnonKey };
}

function parseCookieSession(rawValue: string): CookieSession | null {
  const candidates = [rawValue, decodeURIComponent(rawValue)];

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate) as unknown;

      if (Array.isArray(parsed)) {
        const accessToken = parsed.find((item) => typeof item === "string" && item.length > 0);
        const refreshToken = parsed[1];

        if (typeof accessToken === "string" && typeof refreshToken === "string" && refreshToken.length > 0) {
          return { accessToken, refreshToken };
        }
      }

      if (parsed && typeof parsed === "object") {
        const accessToken = (parsed as { access_token?: unknown }).access_token;
        const refreshToken = (parsed as { refresh_token?: unknown }).refresh_token;

        if (typeof accessToken === "string" && typeof refreshToken === "string" && accessToken.length > 0 && refreshToken.length > 0) {
          return { accessToken, refreshToken };
        }
      }
    } catch {
      // ignore parse errors
    }
  }

  return null;
}

async function getSessionFromCookies() {
  const cookieStore = await cookies();
  const allCookies = cookieStore.getAll();

  const authCookie =
    allCookies.find((cookie) => cookie.name === "sb-ssr-auth-token") ??
    allCookies.find((cookie) => cookie.name.startsWith("sb-") && cookie.name.endsWith("-auth-token")) ??
    null;

  if (!authCookie) {
    return null;
  }

  return parseCookieSession(authCookie.value);
}

export async function createServerSupabaseClient(): Promise<SupabaseClient | null> {
  const env = getSupabaseEnv();
  if (!env) return null;

  const supabase = createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  const session = await getSessionFromCookies();

  if (session) {
    await supabase.auth.setSession({
      access_token: session.accessToken,
      refresh_token: session.refreshToken,
    });
  }

  return supabase;
}
