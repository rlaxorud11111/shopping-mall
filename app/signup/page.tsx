"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSignup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");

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

    const { error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });

    setIsLoading(false);

    if (signUpError) {
      setError(signUpError.message);
      return;
    }

    setMessage("회원가입이 완료되었습니다. 로그인 페이지로 이동해주세요.");
    setTimeout(() => {
      router.push("/login");
    }, 1000);
  };

  return (
    <section className="mx-auto max-w-md space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold">회원가입</h1>
        <p className="mt-2 text-base text-slate-700">신규 회원 정보를 입력해주세요.</p>
      </div>

      <form onSubmit={handleSignup} className="space-y-4 rounded-2xl bg-white p-8 shadow-sm">
        <div className="space-y-2">
          <label htmlFor="signupEmail" className="text-sm font-semibold text-slate-700">
            이메일
          </label>
          <input
            id="signupEmail"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
            placeholder="사용할 이메일을 입력하세요"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="signupPassword" className="text-sm font-semibold text-slate-700">
            비밀번호
          </label>
          <input
            id="signupPassword"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
            placeholder="비밀번호를 입력하세요"
          />
        </div>

        {error ? <p className="text-sm text-red-500">{error}</p> : null}
        {message ? <p className="text-sm text-emerald-600">{message}</p> : null}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full rounded-lg bg-slate-900 px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? "가입 처리 중..." : "회원가입 완료"}
        </button>

        <p className="text-center text-sm text-slate-500">
          이미 계정이 있으신가요?{" "}
          <Link href="/login" className="font-semibold text-slate-900 underline-offset-2 hover:underline">
            로그인
          </Link>
        </p>
      </form>
    </section>
  );
}
