"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";
import { getMyOrders, getOrderStatusLabel, type UserOrder } from "@/lib/order";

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

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">마이페이지</h1>
          <p className="mt-2 text-base text-slate-700">{email ? `${email} 님, 환영합니다.` : "회원님, 환영합니다."}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
        >
          로그아웃
        </button>
      </div>

      <div className="rounded-2xl bg-white p-8 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-900">내 주문 내역</h2>
        {orderError ? <p className="mt-3 text-sm text-rose-500">{orderError}</p> : null}

        {orders.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">아직 주문 내역이 없습니다.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-500">
                  <th className="py-2 font-medium">주문번호</th>
                  <th className="py-2 font-medium">주문금액</th>
                  <th className="py-2 font-medium">상태</th>
                  <th className="py-2 font-medium">주문일시</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id} className="border-b border-slate-100 text-slate-700">
                    <td className="py-3">
                      <Link href={`/mypage/orders/${order.id}`} className="underline-offset-2 hover:underline">
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td className="py-3">₩{new Intl.NumberFormat("ko-KR").format(order.totalPrice)}</td>
                    <td className="py-3">{getOrderStatusLabel(order.status)}</td>
                    <td className="py-3">{new Date(order.createdAt).toLocaleString("ko-KR")}</td>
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
