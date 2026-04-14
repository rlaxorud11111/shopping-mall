"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";
import { getMyOrderById, getOrderStatusLabel, type UserOrderDetail } from "@/lib/order";
import OrderStatusTimeline from "@/app/components/common/OrderStatusTimeline";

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

const STATUS_HELPER_TEXT: Record<string, string> = {
  pending: "결제 확인 후 상품 준비가 시작됩니다.",
  paid: "결제가 확인되어 상품 준비가 진행 중입니다.",
  preparing: "상품 검수 및 출고 준비가 진행 중입니다.",
  shipping: "상품이 출고되어 배송이 진행 중입니다.",
  delivered: "배송이 완료되었습니다. 구매해주셔서 감사합니다.",
  cancelled: "주문이 취소되었습니다.",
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
        ← 주문내역으로 돌아가기
      </Link>

      {error ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8">
          <p className="text-sm text-rose-500">{error}</p>
          {orderId ? <p className="mt-2 text-xs text-slate-400">주문 ID: {orderId}</p> : null}
        </div>
      ) : null}

      {order ? (
        <>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-semibold text-slate-900">주문 상세</h1>
                <p className="mt-2 text-sm text-slate-500">주문번호 {order.orderNumber}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">최종 결제 금액</p>
                <p className="mt-1 text-2xl font-semibold text-slate-900">₩{numberFormatter.format(order.totalPrice)}</p>
              </div>
            </div>

            <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-700">
              <OrderStatusTimeline status={order.status} />
              <p className="font-medium text-slate-900">{getOrderStatusLabel(order.status)}</p>
              <p className="mt-1 text-slate-600">{STATUS_HELPER_TEXT[order.status] ?? "주문 상태를 확인해주세요."}</p>
            </div>

            <div className="mt-5 grid gap-2 text-sm text-slate-600">
              <p className="flex justify-between border-b border-slate-100 pb-2">
                <span>주문일시</span>
                <span className="text-slate-900">{new Date(order.createdAt).toLocaleString("ko-KR")}</span>
              </p>
              <p className="flex justify-between">
                <span>결제수단</span>
                <span className="text-slate-900">{PAYMENT_METHOD_LABEL[order.paymentMethod ?? "pending"] ?? order.paymentMethod ?? "-"}</span>
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-slate-900">배송 정보</h2>
            <div className="mt-4 grid gap-2 text-sm text-slate-600">
              <p className="flex justify-between border-b border-slate-100 pb-2">
                <span>수령인</span>
                <span className="text-slate-900">{order.recipientName ?? "-"}</span>
              </p>
              <p className="flex justify-between border-b border-slate-100 pb-2">
                <span>연락처</span>
                <span className="text-slate-900">{order.recipientPhone ?? "-"}</span>
              </p>
              <p className="flex justify-between">
                <span>배송지</span>
                <span className="text-right text-slate-900">{order.shippingAddress ?? "-"}</span>
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-slate-900">주문 상품</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-500">
                    <th className="py-3 font-medium">상품명</th>
                    <th className="py-3 font-medium">옵션</th>
                    <th className="py-3 text-center font-medium">수량</th>
                    <th className="py-3 text-right font-medium">금액</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id} className="border-b border-slate-100 text-slate-700">
                      <td className="py-4 font-medium text-slate-900">{item.productName}</td>
                      <td className="py-4">{item.optionValue}</td>
                      <td className="py-4 text-center">{item.quantity}</td>
                      <td className="py-4 text-right">₩{numberFormatter.format(item.unitPrice * item.quantity)}</td>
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