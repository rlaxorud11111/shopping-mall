"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { markMyOrderAsPaid } from "@/lib/order";

export default function OrderCompleteClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId") ?? "";
  const orderNumber = searchParams.get("orderNumber") ?? "";
  const status = searchParams.get("status") ?? "pending";
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleMarkAsPaid = async () => {
    if (!orderId) {
      setError("주문 정보가 없습니다.");
      return;
    }

    try {
      setIsSubmitting(true);
      setError("");
      await markMyOrderAsPaid(orderId);
      router.push(`/mypage/orders/${orderId}`);
    } catch (paymentError) {
      const message = paymentError instanceof Error ? paymentError.message : "결제 상태 반영에 실패했습니다.";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <h1 className="text-2xl font-semibold text-slate-900">주문이 생성되었습니다</h1>
        <p className="mt-2 text-sm text-slate-500">결제 연동 전용 단계입니다. 실제 PG 연동 시 이 화면에서 결제창으로 연결됩니다.</p>

        <div className="mt-6 space-y-2 border-y border-slate-200 py-4 text-sm text-slate-600">
          <p className="flex justify-between">
            <span>주문번호</span>
            <span className="text-slate-900">{orderNumber || "-"}</span>
          </p>
          <p className="flex justify-between">
            <span>주문상태</span>
            <span className="text-slate-900">{status === "pending" ? "결제대기" : status}</span>
          </p>
        </div>

        {error ? <p className="mt-3 text-sm text-rose-500">{error}</p> : null}

        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleMarkAsPaid}
            disabled={isSubmitting}
            className="h-11 bg-slate-900 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "처리 중..." : "결제 완료 처리"}
          </button>
          <Link href="/mypage" className="flex h-11 items-center justify-center border border-slate-300 text-sm text-slate-700">
            마이페이지 이동
          </Link>
        </div>
      </div>
    </section>
  );
}
