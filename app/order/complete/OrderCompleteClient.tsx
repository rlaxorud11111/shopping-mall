"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { markMyOrderAsPaid } from "@/lib/order";
import OrderStatusTimeline from "@/app/components/common/OrderStatusTimeline";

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
    <section className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-8">
        <h1 className="text-2xl font-semibold text-slate-900">주문이 접수되었습니다</h1>
        <p className="mt-2 text-sm text-slate-500">감사합니다. 결제 상태가 확인되면 주문이 정상적으로 진행됩니다.</p>

        <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-700">
          <OrderStatusTimeline status={status} />
          <p className="font-medium text-slate-900">다음 단계 안내</p>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-slate-600">
            <li>결제 상태 확인 후 주문 상태가 업데이트됩니다.</li>
            <li>주문 상세 페이지에서 배송/처리 상태를 확인할 수 있습니다.</li>
          </ul>
        </div>

        <div className="mt-6 space-y-2 border-y border-slate-200 py-4 text-sm text-slate-600">
          <p className="flex justify-between">
            <span>주문번호</span>
            <span className="font-medium text-slate-900">{orderNumber || "-"}</span>
          </p>
          <p className="flex justify-between">
            <span>주문상태</span>
            <span className="font-medium text-slate-900">{status === "pending" ? "결제대기" : status}</span>
          </p>
        </div>

        {error ? <p className="mt-3 text-sm text-rose-500">{error}</p> : null}

        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleMarkAsPaid}
            disabled={isSubmitting}
            className="h-11 rounded-md bg-slate-900 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "처리 중..." : "결제 상태 확인"}
          </button>
          <Link href="/mypage" className="flex h-11 items-center justify-center rounded-md border border-slate-300 text-sm text-slate-700">
            주문내역 보기
          </Link>
        </div>
      </div>
    </section>
  );
}