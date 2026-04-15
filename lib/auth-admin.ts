import "server-only";

import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase-server";

type ProfileRoleRow = {
  id: string;
  role: string | null;
};

export function isAdmin(profile: Pick<ProfileRoleRow, "role"> | null | undefined) {
  const isAdmin = profile?.role === "admin";
  return isAdmin;
}

export async function getCurrentAdminUser() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return user;
}

export async function getCurrentUserProfile(userId: string) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return null;

  const { data: profile, error } = await supabase.from("profiles").select("id, role").eq("id", userId).maybeSingle<ProfileRoleRow>();

  if (error) {
    return null;
  }

  return profile;
}

export async function requireAdmin() {
  const user = await getCurrentAdminUser();

  console.log("admin check user exists:", Boolean(user));
  console.log("admin check user:", user?.email);

  if (!user) {
    redirect("/login");
  }

  const profile = await getCurrentUserProfile(user.id);

  console.log("admin check role:", profile?.role);

  if (!isAdmin(profile)) {
    redirect("/");
  }

  return { user, profile };
}