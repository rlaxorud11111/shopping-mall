import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import AdminOrderTable from "@/app/components/admin/AdminOrderTable";
import { getAdminOrders, updateAdminOrderStatus } from "@/lib/admin";

type AdminOrdersPageProps = {
  searchParams: Promise<{
    q?: string;
    status?: string;
    sort?: string;
    updated?: string;
    error?: string;
  }>;
};

const ALLOWED_ORDER_STATUS = [
  "pending",
  "paid",
  "preparing",
  "shipping",
  "delivered",
  "cancel_requested",
  "cancelled",
  "refund_requested",
  "refund_completed",
  "refund_rejected",
] as const;

async function updateOrderStatusInListAction(q: string, statusFilter: string, sort: string, orderId: string, formData: FormData) {
  "use server";

  const nextStatus = String(formData.get("status") ?? "").trim();
  const cancelReason = String(formData.get("cancelReason") ?? "").trim();
  const query = new URLSearchParams();

  if (q) query.set("q", q);
  if (statusFilter && statusFilter !== "all") query.set("status", statusFilter);
  if (sort && sort !== "newest") query.set("sort", sort);

  if (!ALLOWED_ORDER_STATUS.includes(nextStatus as (typeof ALLOWED_ORDER_STATUS)[number])) {
    query.set("error", "invalid");
    redirect(`/admin/orders${query.toString() ? `?${query.toString()}` : ""}`);
  }

  if (["cancel_requested", "cancelled", "refund_requested", "refund_rejected"].includes(nextStatus) && cancelReason.length < 2) {
    query.set("error", "cancel-reason-required");
    redirect(`/admin/orders${query.toString() ? `?${query.toString()}` : ""}`);
  }

  try {
    await updateAdminOrderStatus(orderId, nextStatus as (typeof ALLOWED_ORDER_STATUS)[number], cancelReason);
  } catch {
    query.set("error", "failed");
    redirect(`/admin/orders${query.toString() ? `?${query.toString()}` : ""}`);
  }

  query.set("updated", "1");

  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  redirect(`/admin/orders${query.toString() ? `?${query.toString()}` : ""}`);
}

export default async function AdminOrdersPage({ searchParams }: AdminOrdersPageProps) {
  const resolvedSearchParams = await searchParams;

  const q = resolvedSearchParams.q?.trim() ?? "";
  const status = resolvedSearchParams.status?.trim() || "all";
  const sort = resolvedSearchParams.sort?.trim() || "newest";

  const isUpdated = resolvedSearchParams.updated === "1";
  const hasError =
    resolvedSearchParams.error === "invalid" || resolvedSearchParams.error === "failed" || resolvedSearchParams.error === "cancel-reason-required";

  const [orders, cancelRequestedAlerts, refundRequestedAlerts] = await Promise.all([
    getAdminOrders({ q, status, sort }),
    getAdminOrders({ status: "cancel_requested", sort: "newest" }),
    getAdminOrders({ status: "refund_requested", sort: "newest" }),
  ]);
  const onStatusUpdate = updateOrderStatusInListAction.bind(null, q, status, sort);

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900">주문 관리</h2>
        <p className="mt-1 text-sm text-slate-500">주문번호 검색, 주문 상태 필터, 정렬 기준으로 주문 목록을 확인할 수 있습니다.</p>
      </div>

      {isUpdated ? <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">주문 상태가 업데이트되었습니다.</p> : null}
      {hasError ? (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {resolvedSearchParams.error === "cancel-reason-required" ? "선택한 상태 변경에 필요한 사유를 2자 이상 입력해주세요." : "주문 상태 변경 중 오류가 발생했습니다."}
        </p>
      ) : null}

      <form className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-[1fr_180px_180px_auto] md:items-end">
        <div className="space-y-1">
          <label htmlFor="q" className="text-xs text-slate-500">
            주문번호 검색
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="주문번호를 입력하세요"
            className="h-12 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-900"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="status" className="text-xs text-slate-500">
            주문 상태
          </label>
          <select
            id="status"
            name="status"
            defaultValue={status}
            className="h-12 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-900"
          >
            <option value="all">전체</option>
            <option value="pending">결제대기</option>
            <option value="paid">결제완료</option>
            <option value="preparing">상품준비중</option>
            <option value="shipping">배송중</option>
            <option value="delivered">배송완료</option>
            <option value="cancel_requested">취소요청</option>
            <option value="cancelled">주문취소</option>
            <option value="refund_requested">환불요청</option>
            <option value="refund_completed">환불완료</option>
            <option value="refund_rejected">환불거절</option>
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="sort" className="text-xs text-slate-500">
            정렬
          </label>
          <select
            id="sort"
            name="sort"
            defaultValue={sort}
            className="h-12 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-900"
          >
            <option value="newest">최신 주문순</option>
            <option value="oldest">오래된 주문순</option>
            <option value="amount-desc">금액 높은순</option>
            <option value="amount-asc">금액 낮은순</option>
          </select>
        </div>

        <button type="submit" className="h-12 rounded-xl bg-slate-950 px-4 text-sm font-medium text-white hover:bg-slate-900">
          적용
        </button>
      </form>

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">요청 알림</h3>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
            <p className="text-sm font-semibold text-rose-700">취소요청 ({cancelRequestedAlerts.length})</p>
            {cancelRequestedAlerts.length === 0 ? (
              <p className="mt-2 text-xs text-rose-600/80">현재 접수된 취소요청이 없습니다.</p>
            ) : (
              <ul className="mt-2 space-y-1 text-xs text-rose-700">
                {cancelRequestedAlerts.slice(0, 5).map((order) => (
                  <li key={order.id}>
                    <Link href={`/admin/orders/${order.id}`} className="underline-offset-2 hover:underline">
                      {order.orderNumber} · {order.requestReason ?? "사유 없음"}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-purple-200 bg-purple-50 p-4">
            <p className="text-sm font-semibold text-purple-700">환불요청 ({refundRequestedAlerts.length})</p>
            {refundRequestedAlerts.length === 0 ? (
              <p className="mt-2 text-xs text-purple-600/80">현재 접수된 환불요청이 없습니다.</p>
            ) : (
              <ul className="mt-2 space-y-1 text-xs text-purple-700">
                {refundRequestedAlerts.slice(0, 5).map((order) => (
                  <li key={order.id}>
                    <Link href={`/admin/orders/${order.id}`} className="underline-offset-2 hover:underline">
                      {order.orderNumber} · {order.requestReason ?? "사유 없음"}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <AdminOrderTable orders={orders} onStatusUpdate={onStatusUpdate} />
    </section>
  );
}
