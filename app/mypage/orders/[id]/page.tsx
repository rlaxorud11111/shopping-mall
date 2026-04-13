"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";
import { getMyOrderById, getOrderStatusLabel, type UserOrderDetail } from "@/lib/order";

type OrderDetailPageProps = {
  params: Promise<{ id: string }>;
};

const numberFormatter = new Intl.NumberFormat("ko-KR");

const PAYMENT_METHOD_LABEL: Record<string, string> = {
  card: "신용/체크카드",
  bank_transfer: "계좌이체",
  kakao_pay: "카카오페이",
  pending: "결제수단 미정",
};

export default function OrderDetailPage({ params }: OrderDetailPageProps) {
  const router = useRouter();
  const [orderId, setOrderId] = useState("");
  const [order, setOrder] = useState<UserOrderDetail | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const initialize = async () => {
      const { id } = await params;
      setOrderId(id);

      const supabase = getSupabaseClient();
      if (!supabase) {
        router.replace("/login");
        return;
      }

      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        router.replace("/login");
        return;
      }

      try {
        const detail = await getMyOrderById(id);

        if (!detail) {
          setError("주문 정보를 찾을 수 없습니다.");
          return;
        }

        setOrder(detail);
      } catch (detailError) {
        const message = detailError instanceof Error ? detailError.message : "주문 상세 조회 중 오류가 발생했습니다.";
        setError(message);
      }
    };

    initialize();
  }, [params, router]);

  return (
    <section className="space-y-6">
      <Link href="/mypage" className="inline-flex text-sm font-medium text-slate-600 underline-offset-2 hover:underline">
        ← 마이페이지로
      </Link>

      {error ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8">
          <p className="text-sm text-rose-500">{error}</p>
          {orderId ? <p className="mt-2 text-xs text-slate-400">주문 ID: {orderId}</p> : null}
        </div>
      ) : null}

      {order ? (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white p-8">
            <h1 className="text-2xl font-semibold text-slate-900">주문 상세</h1>
            <div className="mt-4 grid gap-2 text-sm text-slate-600">
              <p className="flex justify-between border-b border-slate-100 pb-2">
                <span>주문번호</span>
                <span className="text-slate-900">{order.orderNumber}</span>
              </p>
              <p className="flex justify-between border-b border-slate-100 pb-2">
                <span>주문일시</span>
                <span className="text-slate-900">{new Date(order.createdAt).toLocaleString("ko-KR")}</span>
              </p>
              <p className="flex justify-between border-b border-slate-100 pb-2">
                <span>주문상태</span>
                <span className="text-slate-900">{getOrderStatusLabel(order.status)}</span>
              </p>
              <p className="flex justify-between">
                <span>총 결제 금액</span>
                <span className="text-lg font-semibold text-slate-900">₩{numberFormatter.format(order.totalPrice)}</span>
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8">
            <h2 className="text-xl font-semibold text-slate-900">배송 / 결제 정보</h2>
            <div className="mt-4 grid gap-2 text-sm text-slate-600">
              <p className="flex justify-between border-b border-slate-100 pb-2">
                <span>수령인</span>
                <span className="text-slate-900">{order.recipientName ?? "-"}</span>
              </p>
              <p className="flex justify-between border-b border-slate-100 pb-2">
                <span>연락처</span>
                <span className="text-slate-900">{order.recipientPhone ?? "-"}</span>
              </p>
              <p className="flex justify-between border-b border-slate-100 pb-2">
                <span>배송지</span>
                <span className="text-right text-slate-900">{order.shippingAddress ?? "-"}</span>
              </p>
              <p className="flex justify-between">
                <span>결제수단</span>
                <span className="text-slate-900">{PAYMENT_METHOD_LABEL[order.paymentMethod ?? "pending"] ?? order.paymentMethod ?? "-"}</span>
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-8">
            <h2 className="text-xl font-semibold text-slate-900">주문 상품</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-500">
                    <th className="py-2 font-medium">상품명</th>
                    <th className="py-2 font-medium">옵션</th>
                    <th className="py-2 font-medium">수량</th>
                    <th className="py-2 font-medium">단가</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id} className="border-b border-slate-100 text-slate-700">
                      <td className="py-3">{item.productName}</td>
                      <td className="py-3">{item.optionValue}</td>
                      <td className="py-3">{item.quantity}</td>
                      <td className="py-3">₩{numberFormatter.format(item.unitPrice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </section>
  );
}
