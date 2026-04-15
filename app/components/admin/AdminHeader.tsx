"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { clearServerAuthCookie, getSupabaseClient } from "@/lib/supabase";

type AdminHeaderProps = {
  adminEmail: string;
};

export default function AdminHeader({ adminEmail }: AdminHeaderProps) {
  const router = useRouter();

  const handleLogout = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      router.push("/login");
      return;
    }

    await supabase.auth.signOut();
    clearServerAuthCookie();
    router.push("/login");
    router.refresh();
  };

  return (
    <header className="border-b border-slate-200 bg-white px-4 py-4 text-slate-900 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-slate-500">Admin Dashboard</p>
          <h1 className="text-lg font-semibold text-slate-900">관리자 페이지</h1>
        </div>

        <div className="flex items-center gap-2 text-sm">
          <span className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-700">{adminEmail}</span>
          <Link href="/" className="h-10 rounded-xl border border-slate-200 px-3 text-slate-700 transition-colors hover:bg-slate-50 inline-flex items-center">
            사이트로 이동
          </Link>
          <button type="button" onClick={handleLogout} className="h-10 rounded-xl bg-slate-950 px-3 text-white transition-colors hover:bg-slate-900">
            로그아웃
          </button>
        </div>
      </div>
    </header>
  );
}
