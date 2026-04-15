"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { clearServerAuthCookie, getSupabaseClient } from "@/lib/supabase";
import { getMyOrders, getOrderStatusLabel, type UserOrder } from "@/lib/order";

const numberFormatter = new Intl.NumberFormat("ko-KR");
const ORDER_FLOW = ["pending", "paid", "preparing", "shipping", "delivered"] as const;

const STATUS_STYLE_MAP: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700",
  paid: "bg-emerald-50 text-emerald-700",
  preparing: "bg-blue-50 text-blue-700",
  shipping: "bg-indigo-50 text-indigo-700",
  delivered: "bg-slate-100 text-slate-700",
  cancel_requested: "bg-orange-50 text-orange-700",
  cancelled: "bg-rose-50 text-rose-700",
  refund_requested: "bg-purple-50 text-purple-700",
  refund_completed: "bg-teal-50 text-teal-700",
  refund_rejected: "bg-red-50 text-red-700",
};

function toDisplayNameFallback(value: string | null | undefined) {
  if (!value) return "회원";
  const trimmed = value.trim();
  if (!trimmed) return "회원";
  return trimmed;
}

async function resolveProfileInfo(
  supabase: NonNullable<ReturnType<typeof getSupabaseClient>>,
  userId: string,
  fallbackName?: string,
) {
  const columnCandidates = ["name", "full_name", "nickname"] as const;
  let role = "";
  let displayName = toDisplayNameFallback(fallbackName);

  for (const columnName of columnCandidates) {
    const { data, error } = await supabase.from("profiles").select(`role,${columnName}`).eq("id", userId).maybeSingle();

    if (error) {
      const isMissingColumn = error.message.includes("column") && error.message.includes("does not exist");
      if (isMissingColumn || error.message.includes("Could not find the '")) {
        continue;
      }

      return { role: "", displayName };
    }

    if (data) {
      const profileRow = data as Record<string, unknown>;
      role = typeof profileRow.role === "string" ? profileRow.role : "";
      const rawName = typeof profileRow[columnName] === "string" ? (profileRow[columnName] as string) : "";
      displayName = rawName ? rawName : "회원";
    }

    return { role, displayName };
  }

  const { data } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
  if (data?.role && typeof data.role === "string") {
    role = data.role;
  }

  return { role, displayName };
}

function buildTrackingUrl(carrier: string | null, trackingNumber: string | null) {
  if (!carrier || !trackingNumber) return null;

  const normalized = carrier.replaceAll(" ", "").toLowerCase();
  const encodedNumber = encodeURIComponent(trackingNumber);

  if (normalized.includes("cj") || normalized.includes("대한통운")) {
    return `https://www.cjlogistics.com/ko/tool/parcel/tracking?gnbInvcNo=${encodedNumber}`;
  }

  if (normalized.includes("한진")) {
    return `https://www.hanjin.com/kor/CMS/DeliveryMgr/WaybillResult.do?mCode=MN038&schLang=KR&wbl_num=${encodedNumber}`;
  }

  if (normalized.includes("롯데")) {
    return `https://www.lotteglogis.com/home/reservation/tracking/linkView?InvNo=${encodedNumber}`;
  }

  if (normalized.includes("우체국")) {
    return `https://service.epost.go.kr/trace.RetrieveDomRigiTraceList.comm?sid1=${encodedNumber}`;
  }

  return `https://tracker.delivery/#/${encodeURIComponent(carrier)}/${encodedNumber}`;
}

function MiniOrderProgress({ status }: { status: string }) {
  if (status === "cancelled") {
    return <span className="text-xs text-rose-500">취소됨</span>;
  }

  if (status === "cancel_requested") {
    return <span className="text-xs text-orange-600">취소요청</span>;
  }

  if (status === "refund_requested") {
    return <span className="text-xs text-purple-600">환불요청</span>;
  }

  if (status === "refund_completed") {
    return <span className="text-xs text-teal-600">환불완료</span>;
  }

  if (status === "refund_rejected") {
    return <span className="text-xs text-red-600">환불거절</span>;
  }

  const currentIndex = ORDER_FLOW.indexOf(status as (typeof ORDER_FLOW)[number]);

  return (
    <div className="inline-flex items-center gap-1.5">
      {ORDER_FLOW.map((step, index) => {
        const isActive = currentIndex >= 0 && index <= currentIndex;
        return <span key={step} className={`h-1.5 w-5 rounded-full ${isActive ? "bg-slate-700" : "bg-slate-200"}`} />;
      })}
    </div>
  );
}

export default function MyPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("회원");
  const [orders, setOrders] = useState<UserOrder[]>([]);
  const [orderError, setOrderError] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [orderSearch, setOrderSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [activeOrderTab, setActiveOrderTab] = useState<"recent" | "past">("recent");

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

      const profileInfo = await resolveProfileInfo(
        supabase,
        data.session.user.id,
        typeof data.session.user.user_metadata?.name === "string" ? data.session.user.user_metadata.name : undefined,
      );
      setDisplayName(profileInfo.displayName);
      setIsAdmin(profileInfo.role === "admin");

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

      void (async () => {
        const profileInfo = await resolveProfileInfo(
          supabase,
          session.user.id,
          typeof session.user.user_metadata?.name === "string" ? session.user.user_metadata.name : undefined,
        );
        setDisplayName(profileInfo.displayName);
        setIsAdmin(profileInfo.role === "admin");
      })();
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
    clearServerAuthCookie();
    router.push("/");
    router.refresh();
  };

  const summary = useMemo(() => {
    const totalOrderCount = orders.length;
    const totalOrderAmount = orders.reduce((sum, order) => sum + order.totalPrice, 0);
    const pendingCount = orders.filter((order) => order.status === "pending").length;
    const shippingCount = orders.filter((order) => order.status === "shipping").length;
    const deliveredCount = orders.filter((order) => order.status === "delivered").length;

    return {
      totalOrderCount,
      totalOrderAmount,
      pendingCount,
      shippingCount,
      deliveredCount,
    };
  }, [orders]);

  const orderTabSummary = useMemo(() => {
    const recentCount = orders.filter((order) => order.status !== "delivered").length;
    const pastCount = orders.filter((order) => order.status === "delivered").length;
    const shippingInRecentCount = orders.filter((order) => order.status === "shipping").length;

    return {
      recentCount,
      pastCount,
      shippingInRecentCount,
    };
  }, [orders]);

  const filtered = useMemo(() => {
    const keyword = orderSearch.trim().toLowerCase();

    const baseFiltered = orders.filter((order) => {
      if (!keyword) return true;
      return order.orderNumber.toLowerCase().includes(keyword);
    });

    const recentOrders = baseFiltered.filter((order) => order.status !== "delivered");
    const pastDeliveredOrders = baseFiltered.filter((order) => order.status === "delivered");

    const statusFilteredRecentOrders = statusFilter === "all" ? recentOrders : recentOrders.filter((order) => order.status === statusFilter);

    return {
      recentOrders: statusFilteredRecentOrders,
      pastDeliveredOrders,
    };
  }, [orders, orderSearch, statusFilter]);

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-slate-50 px-6 py-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">MY PAGE</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-900">쇼핑 마이페이지</h1>
            <p className="mt-2 text-sm text-slate-500">{displayName ? `${displayName} 님, 오늘도 즐거운 쇼핑 되세요.` : "회원님, 환영합니다."}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin ? (
              <>
                <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700">ADMIN</span>
                <Link
                  href="/admin"
                  className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-200"
                >
                  관리자 페이지 이동
                </Link>
              </>
            ) : null}
            <button
              type="button"
              onClick={handleLogout}
              className="h-10 rounded-xl border border-slate-200 bg-slate-100 px-4 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-200"
            >
              로그아웃
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-semibold tracking-wide text-slate-400">SHOPPING INFO</p>
          <div className="mt-3 space-y-2 text-sm text-slate-700">
            <Link href="/mypage" className="block rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 hover:bg-slate-200">
              주문/배송 조회
            </Link>
            <Link href="/cart" className="block rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 hover:bg-slate-200">
              장바구니
            </Link>
            <Link href="/products" className="block rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 hover:bg-slate-200">
              상품 보러가기
            </Link>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-semibold tracking-wide text-slate-400">SHOPPING Q&amp;A</p>
          <div className="mt-3 space-y-2 text-sm text-slate-700">
            <p className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-2">자주 묻는 질문</p>
            <p className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-2">취소/교환/환불 안내</p>
            <p className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-2">문의 답변 확인</p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-semibold tracking-wide text-slate-400">CUSTOMER INFO</p>
          <div className="mt-3 space-y-2 text-sm text-slate-700">
            <p className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-2">고객센터 09:00 - 18:00</p>
            <p className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-2">이메일: support@shop.local</p>
            <p className="rounded-xl border border-slate-200 bg-slate-100 px-3 py-2">주말/공휴일 휴무</p>
          </div>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-2">
          <p className="text-xs text-slate-500">총 주문 건수</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">{summary.totalOrderCount}건</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-2">
          <p className="text-xs text-slate-500">누적 주문 금액</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">₩{numberFormatter.format(summary.totalOrderAmount)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">상태 요약</p>
          <div className="mt-2 space-y-1 text-xs text-slate-600">
            <p>결제대기 {summary.pendingCount}건</p>
            <p>배송중 {summary.shippingCount}건</p>
            <p>배송완료 {summary.deliveredCount}건</p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">주문/배송 조회</h2>
            <p className="text-xs text-slate-400">최신 주문은 배송중/처리중 중심으로, 배송완료 주문은 지난 주문 탭에서 확인할 수 있습니다.</p>
          </div>
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setActiveOrderTab("recent")}
              className={`inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm ${activeOrderTab === "recent" ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"}`}
            >
              <span>최근 주문 ({orderTabSummary.recentCount})</span>
              {orderTabSummary.shippingInRecentCount > 0 ? (
                <span className={`rounded-full px-2 py-0.5 text-[11px] ${activeOrderTab === "recent" ? "bg-white/20 text-white" : "bg-indigo-100 text-indigo-700"}`}>
                  배송중 {orderTabSummary.shippingInRecentCount}
                </span>
              ) : null}
            </button>
            <button
              type="button"
              onClick={() => setActiveOrderTab("past")}
              className={`h-9 rounded-lg px-3 text-sm ${activeOrderTab === "past" ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"}`}
            >
              지난 주문 ({orderTabSummary.pastCount})
            </button>
          </div>
        </div>

        {orderError ? <p className="mt-3 text-sm text-rose-500">{orderError}</p> : null}

        <div className="mt-4 grid gap-3 md:grid-cols-[1fr_220px]">
          <input
            value={orderSearch}
            onChange={(event) => setOrderSearch(event.target.value)}
            placeholder="주문번호 검색"
            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-slate-900"
          />
          {activeOrderTab === "recent" ? (
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-slate-900"
            >
              <option value="all">최근 주문 전체 상태</option>
              <option value="pending">결제대기</option>
              <option value="paid">결제완료</option>
              <option value="preparing">상품준비중</option>
              <option value="shipping">배송중</option>
              <option value="cancel_requested">취소요청</option>
              <option value="cancelled">주문취소</option>
              <option value="refund_requested">환불요청</option>
              <option value="refund_completed">환불완료</option>
              <option value="refund_rejected">환불거절</option>
            </select>
          ) : (
            <div className="flex h-11 items-center rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-500">지난 주문은 배송완료만 표시</div>
          )}
        </div>

        {orders.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed border-slate-300 py-10 text-center">
            <p className="text-sm text-slate-500">아직 주문 내역이 없습니다.</p>
            <Link href="/products" className="mt-4 inline-flex h-10 items-center justify-center rounded-md border border-slate-300 px-4 text-sm text-slate-700">
              상품 보러가기
            </Link>
          </div>
        ) : (
          activeOrderTab === "recent" ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[940px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-500">
                    <th className="py-3 font-medium">주문번호</th>
                    <th className="py-3 font-medium">주문일시</th>
                    <th className="py-3 font-medium">상태</th>
                    <th className="py-3 font-medium">진행</th>
                    <th className="py-3 font-medium">배송조회</th>
                    <th className="py-3 text-right font-medium">주문금액</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.recentOrders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                        조건에 맞는 최근 주문이 없습니다.
                      </td>
                    </tr>
                  ) : (
                    filtered.recentOrders.map((order) => {
                      const trackingUrl = buildTrackingUrl(order.shippingCarrier, order.trackingNumber);

                      return (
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
                          </td>
                          <td className="py-4">
                            <MiniOrderProgress status={order.status} />
                          </td>
                          <td className="py-4">
                            {trackingUrl ? (
                              <a
                                href={trackingUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex h-8 items-center rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-700 hover:bg-slate-100"
                              >
                                배송조회
                              </a>
                            ) : (
                              <span className="text-xs text-slate-400">운송장 준비중</span>
                            )}
                          </td>
                          <td className="py-4 text-right font-semibold text-slate-900">₩{numberFormatter.format(order.totalPrice)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="text-sm font-semibold text-slate-900">지난 주문 (보관된 배송완료 주문)</h3>
              <p className="mt-1 text-xs text-slate-500">삭제되지 않고 보관되며, 검색으로 다시 볼 수 있습니다.</p>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-slate-500">
                      <th className="py-2.5 font-medium">주문번호</th>
                      <th className="py-2.5 font-medium">주문일시</th>
                      <th className="py-2.5 font-medium">상태</th>
                      <th className="py-2.5 text-right font-medium">주문금액</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.pastDeliveredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-sm text-slate-500">
                          보관된 지난 주문이 없습니다.
                        </td>
                      </tr>
                    ) : (
                      filtered.pastDeliveredOrders.map((order) => (
                        <tr key={order.id} className="border-b border-slate-100 text-slate-700 last:border-b-0">
                          <td className="py-3">
                            <Link href={`/mypage/orders/${order.id}`} className="font-medium text-slate-900 underline-offset-2 hover:underline">
                              {order.orderNumber}
                            </Link>
                          </td>
                          <td className="py-3">{new Date(order.createdAt).toLocaleString("ko-KR")}</td>
                          <td className="py-3">배송완료</td>
                          <td className="py-3 text-right font-semibold text-slate-900">₩{numberFormatter.format(order.totalPrice)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )
        )}
      </div>
    </section>
  );
}