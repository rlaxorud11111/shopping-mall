"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { SIGNUP_AGREEMENTS, type SignupAgreementKey } from "@/app/components/auth/signupTerms";
import { getSupabaseClient } from "@/lib/supabase";

type AgreementState = Record<SignupAgreementKey, boolean>;

const INITIAL_AGREEMENTS: AgreementState = {
  age14: false,
  terms: false,
  privacy: false,
  emailMarketing: false,
  smsMarketing: false,
};

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [agreements, setAgreements] = useState<AgreementState>(INITIAL_AGREEMENTS);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const requiredAgreementKeys = useMemo(
    () => SIGNUP_AGREEMENTS.filter((item) => item.required).map((item) => item.key),
    [],
  );

  const allRequiredChecked = requiredAgreementKeys.every((key) => agreements[key]);

  const handleAgreementChange = (key: SignupAgreementKey, checked: boolean) => {
    setAgreements((prev) => ({ ...prev, [key]: checked }));
  };

  const handleSignup = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!name.trim() || !email.trim() || !password.trim() || !passwordConfirm.trim()) {
      setError("이름, 이메일, 비밀번호, 비밀번호 확인을 모두 입력해주세요.");
      return;
    }

    if (!isValidEmail(email.trim())) {
      setError("올바른 이메일 형식을 입력해주세요.");
      return;
    }

    if (password !== passwordConfirm) {
      setError("비밀번호와 비밀번호 확인이 일치하지 않습니다.");
      return;
    }

    if (!allRequiredChecked) {
      setError("필수 약관 동의 항목을 모두 체크해주세요.");
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      setError("인증 설정을 불러오지 못했습니다. 환경변수를 확인해주세요.");
      return;
    }

    setIsLoading(true);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        data: {
          name: trimmedName,
        },
      },
    });

    if (signUpError) {
      setIsLoading(false);
      setError(signUpError.message);
      return;
    }

    const userId = signUpData.user?.id;

    if (userId) {
      const profileColumnCandidates = ["name", "full_name", "nickname"] as const;
      let profileWriteSucceeded = false;

      for (const columnName of profileColumnCandidates) {
        const payload: { id: string; [key: string]: string } = { id: userId };
        payload[columnName] = trimmedName;

        const { error: profileError } = await supabase.from("profiles").upsert(payload, { onConflict: "id" });

        if (!profileError) {
          profileWriteSucceeded = true;
          break;
        }

        const isMissingColumn = profileError.message.includes("column") && profileError.message.includes("does not exist");
        if (isMissingColumn || profileError.message.includes("Could not find the '")) {
          continue;
        }

        setIsLoading(false);
        setError(profileError.message);
        return;
      }

      if (!profileWriteSucceeded) {
        const { error: ensureProfileError } = await supabase.from("profiles").upsert({ id: userId }, { onConflict: "id" });
        if (ensureProfileError) {
          setIsLoading(false);
          setError(ensureProfileError.message);
          return;
        }
      }
    }

    setIsLoading(false);
    setMessage("회원가입이 완료되었습니다. 로그인 페이지로 이동해주세요.");
    setTimeout(() => {
      router.push("/login");
    }, 1000);
  };

  return (
    <section className="mx-auto max-w-xl space-y-7">
      <div className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">회원가입</h1>
        <p className="mt-2 text-base text-slate-700">신규 회원 정보를 입력해주세요.</p>
      </div>

      <form onSubmit={handleSignup} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-8">
        <div className="space-y-2">
          <label htmlFor="signupName" className="text-sm font-medium text-slate-600">
            이름
          </label>
          <input
            id="signupName"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="h-12 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-900 outline-none focus:border-slate-900"
            placeholder="이름을 입력하세요"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="signupEmail" className="text-sm font-medium text-slate-600">
            이메일
          </label>
          <input
            id="signupEmail"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-12 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-900 outline-none focus:border-slate-900"
            placeholder="사용할 이메일을 입력하세요"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="signupPassword" className="text-sm font-medium text-slate-600">
            비밀번호
          </label>
          <input
            id="signupPassword"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="h-12 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-900 outline-none focus:border-slate-900"
            placeholder="비밀번호를 입력하세요"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="signupPasswordConfirm" className="text-sm font-medium text-slate-600">
            비밀번호 확인
          </label>
          <input
            id="signupPasswordConfirm"
            type="password"
            value={passwordConfirm}
            onChange={(event) => setPasswordConfirm(event.target.value)}
            className="h-12 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-900 outline-none focus:border-slate-900"
            placeholder="비밀번호를 다시 입력하세요"
          />
        </div>

        <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-semibold text-slate-900">약관 동의</p>
          <div className="space-y-3">
            {SIGNUP_AGREEMENTS.map((agreement) => (
              <div key={agreement.key} className="space-y-2">
                <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={agreements[agreement.key]}
                    onChange={(event) => handleAgreementChange(agreement.key, event.target.checked)}
                    className="h-4 w-4"
                  />
                  <span>
                    {agreement.label} {agreement.required ? <span className="text-rose-500">(필수)</span> : <span className="text-slate-400">(선택)</span>}
                  </span>
                </label>
                {agreement.description ? <p className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500">{agreement.description}</p> : null}
              </div>
            ))}
          </div>
        </div>

        {error ? <p className="text-sm text-red-500">{error}</p> : null}
        {message ? <p className="text-sm text-emerald-600">{message}</p> : null}

        <button
          type="submit"
          disabled={isLoading}
          className="h-12 w-full rounded-xl bg-slate-950 px-4 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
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
