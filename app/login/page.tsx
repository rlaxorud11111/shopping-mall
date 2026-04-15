"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient, syncServerAuthCookie } from "@/lib/supabase";
import { migrateLocalCartToSupabase } from "@/lib/cart";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("이메일과 비밀번호를 입력해주세요.");
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      setError("인증 설정을 불러오지 못했습니다. 환경변수를 확인해주세요.");
      return;
    }

    setIsLoading(true);

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setIsLoading(false);

    if (signInError) {
      setError(signInError.message);
      return;
    }

    const { data: sessionData } = await supabase.auth.getSession();
    syncServerAuthCookie(sessionData.session ?? null);

    try {
      await migrateLocalCartToSupabase();
    } catch (migrationError) {
      const message = migrationError instanceof Error ? migrationError.message : "장바구니 이전 중 오류가 발생했습니다.";
      setError(message);
      return;
    }

    router.push("/mypage");
    router.refresh();
  };

  return (
    <section className="mx-auto max-w-md space-y-7">
      <div className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">로그인</h1>
        <p className="mt-2 text-base text-slate-700">마이페이지 이용을 위해 로그인해주세요.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-8">
        <div className="space-y-2">
          <label htmlFor="email" className="text-sm font-medium text-slate-600">
            이메일
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-12 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-900 outline-none focus:border-slate-900"
            placeholder="이메일을 입력하세요"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="password" className="text-sm font-medium text-slate-600">
            비밀번호
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="h-12 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-900 outline-none focus:border-slate-900"
            placeholder="비밀번호를 입력하세요"
          />
        </div>

        {error ? <p className="text-sm text-red-500">{error}</p> : null}

        <button
          type="submit"
          disabled={isLoading}
          className="h-12 w-full rounded-xl bg-slate-950 px-4 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? "로그인 중..." : "로그인"}
        </button>

        <p className="text-center text-sm text-slate-500">
          아직 회원이 아니신가요?{" "}
          <Link href="/signup" className="font-semibold text-slate-900 underline-offset-2 hover:underline">
            회원가입
          </Link>
        </p>
      </form>
    </section>
  );
}
