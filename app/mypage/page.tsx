"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";
import { getMyOrders, getOrderStatusLabel, type UserOrder } from "@/lib/order";

const numberFormatter = new Intl.NumberFormat("ko-KR");
const ORDER_FLOW = ["pending", "paid", "preparing", "shipping", "delivered"] as const;

const STATUS_STYLE_MAP: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700",
  paid: "bg-emerald-50 text-emerald-700",
  preparing: "bg-blue-50 text-blue-700",
  shipping: "bg-indigo-50 text-indigo-700",
  delivered: "bg-slate-100 text-slate-700",
  cancelled: "bg-rose-50 text-rose-700",
};

function MiniOrderProgress({ status }: { status: string }) {
  if (status === "cancelled") {
    return <p className="text-[11px] text-rose-500">취소됨</p>;
  }

  const currentIndex = ORDER_FLOW.indexOf(status as (typeof ORDER_FLOW)[number]);

  return (
    <div className="mt-1 flex items-center gap-1">
      {ORDER_FLOW.map((step, index) => {
        const isActive = currentIndex >= 0 && index <= currentIndex;
        return <span key={step} className={`h-1 w-5 rounded-full ${isActive ? "bg-slate-700" : "bg-slate-200"}`} />;
      })}
    </div>
  );
}

export default function MyPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [orders, setOrders] = useState<UserOrder[]>([]);
  const [orderError, setOrderError] = useState("");

  useEffect(() => {
    const supabase = getSupabaseClient();

    if (!supabase) {
      router.replace("/login");
      return;
    }

    const initialize = async () => {
      const { data } = await supabase.auth.getSession();

      if (!data.session) {
        router.replace("/login");
        return;
      }

      setEmail(data.session.user.email ?? "");

      try {
        const myOrders = await getMyOrders();
        setOrders(myOrders);
      } catch (error) {
        const message = error instanceof Error ? error.message : "주문 내역을 불러오지 못했습니다.";
        setOrderError(message);
      }
    };

    initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        router.replace("/login");
        return;
      }

      setEmail(session.user.email ?? "");
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [router]);

  const handleLogout = async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      router.push("/login");
      return;
    }

    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  const summary = useMemo(() => {
    const totalOrderCount = orders.length;
    const totalOrderAmount = orders.reduce((sum, order) => sum + order.totalPrice, 0);
    return { totalOrderCount, totalOrderAmount };
  }, [orders]);

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-6 py-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">마이페이지</h1>
          <p className="mt-2 text-sm text-slate-600">{email ? `${email} 님, 최근 주문 내역을 확인해보세요.` : "회원님, 환영합니다."}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
        >
          로그아웃
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">총 주문 건수</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{summary.totalOrderCount}건</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">누적 주문 금액</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">₩{numberFormatter.format(summary.totalOrderAmount)}</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">내 주문 내역</h2>
          <p className="text-xs text-slate-400">최근 주문 순으로 표시됩니다.</p>
        </div>

        {orderError ? <p className="mt-3 text-sm text-rose-500">{orderError}</p> : null}

        {orders.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed border-slate-300 py-10 text-center">
            <p className="text-sm text-slate-500">아직 주문 내역이 없습니다.</p>
            <Link href="/products" className="mt-4 inline-flex h-10 items-center justify-center rounded-md border border-slate-300 px-4 text-sm text-slate-700">
              상품 보러가기
            </Link>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-500">
                  <th className="py-3 font-medium">주문번호</th>
                  <th className="py-3 font-medium">주문일시</th>
                  <th className="py-3 font-medium">상태</th>
                  <th className="py-3 text-right font-medium">주문금액</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id} className="border-b border-slate-100 text-slate-700">
                    <td className="py-4">
                      <Link href={`/mypage/orders/${order.id}`} className="font-medium text-slate-900 underline-offset-2 hover:underline">
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td className="py-4">{new Date(order.createdAt).toLocaleString("ko-KR")}</td>
                    <td className="py-4">
                      <span className={`rounded-full px-2.5 py-1 text-xs ${STATUS_STYLE_MAP[order.status] ?? "bg-slate-100 text-slate-700"}`}>
                        {getOrderStatusLabel(order.status)}
                      </span>
                      <MiniOrderProgress status={order.status} />
                    </td>
                    <td className="py-4 text-right font-semibold text-slate-900">₩{numberFormatter.format(order.totalPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}