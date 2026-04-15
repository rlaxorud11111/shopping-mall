import Link from "next/link";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import OrderStatusTimeline from "@/app/components/common/OrderStatusTimeline";
import { getAdminOrderById, getAdminOrderStatusHistory, updateAdminOrderStatus, updateAdminOrderTracking } from "@/lib/admin";
import { getOrderStatusLabel } from "@/lib/order";

type AdminOrderDetailPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; trackingSaved?: string; error?: string }>;
};

const numberFormatter = new Intl.NumberFormat("ko-KR");

const PAYMENT_METHOD_LABEL_MAP: Record<string, string> = {
  card: "신용/체크카드",
  bank_transfer: "계좌이체",
  kakaopay: "카카오페이",
  naverpay: "네이버페이",
  pending: "결제수단 미선택",
};

function toPaymentMethodLabel(paymentMethod: string | null) {
  if (!paymentMethod) return "-";
  return PAYMENT_METHOD_LABEL_MAP[paymentMethod] ?? paymentMethod;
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

async function updateOrderStatusAction(orderId: string, formData: FormData) {
  "use server";

  const status = String(formData.get("status") ?? "").trim();
  const cancelReason = String(formData.get("cancelReason") ?? "").trim();

  const allowedStatus = [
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

  if (!allowedStatus.includes(status as (typeof allowedStatus)[number])) {
    redirect(`/admin/orders/${orderId}?error=invalid`);
  }

  if (["cancel_requested", "cancelled", "refund_requested", "refund_rejected"].includes(status) && cancelReason.length < 2) {
    redirect(`/admin/orders/${orderId}?error=cancel-reason-required`);
  }

  try {
    await updateAdminOrderStatus(orderId, status as (typeof allowedStatus)[number], cancelReason);
  } catch {
    redirect(`/admin/orders/${orderId}?error=failed`);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  redirect(`/admin/orders/${orderId}?saved=1`);
}

async function updateOrderTrackingAction(orderId: string, formData: FormData) {
  "use server";

  const shippingCarrier = String(formData.get("shippingCarrier") ?? "").trim();
  const trackingNumber = String(formData.get("trackingNumber") ?? "").trim();

  if (shippingCarrier.length < 2 || trackingNumber.length < 4) {
    redirect(`/admin/orders/${orderId}?error=tracking-required`);
  }

  try {
    await updateAdminOrderTracking(orderId, shippingCarrier, trackingNumber);
  } catch {
    redirect(`/admin/orders/${orderId}?error=tracking-failed`);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/mypage");
  revalidatePath(`/mypage/orders/${orderId}`);
  redirect(`/admin/orders/${orderId}?trackingSaved=1`);
}

export default async function AdminOrderDetailPage({ params, searchParams }: AdminOrderDetailPageProps) {
  const { id } = await params;
  const resolvedSearchParams = await searchParams;

  const [order, history] = await Promise.all([getAdminOrderById(id), getAdminOrderStatusHistory(id)]);

  if (!order) {
    notFound();
  }

  const isSaved = resolvedSearchParams.saved === "1";
  const isTrackingSaved = resolvedSearchParams.trackingSaved === "1";
  const trackingUrl = buildTrackingUrl(order.shippingCarrier, order.trackingNumber);
  const hasError =
    resolvedSearchParams.error === "invalid" ||
    resolvedSearchParams.error === "failed" ||
    resolvedSearchParams.error === "cancel-reason-required" ||
    resolvedSearchParams.error === "tracking-required" ||
    resolvedSearchParams.error === "tracking-failed";

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">주문 상세 / 상태 변경</h2>
          <p className="mt-1 text-sm text-slate-500">주문 기본 정보와 주문 상품을 확인하고 상태를 변경할 수 있습니다.</p>
        </div>
        <Link href="/admin/orders" className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100">
          목록으로
        </Link>
      </div>

      {isSaved ? <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">주문 상태가 저장되었습니다.</p> : null}
      {isTrackingSaved ? <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">운송장 정보가 저장되었고 상태가 배송중으로 변경되었습니다.</p> : null}
      {hasError ? (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {resolvedSearchParams.error === "cancel-reason-required"
            ? "선택한 상태 변경에 필요한 사유를 2자 이상 입력해주세요."
            : resolvedSearchParams.error === "tracking-required"
              ? "택배사명(2자 이상)과 운송장번호(4자 이상)를 입력해주세요."
              : "저장 중 오류가 발생했습니다. 다시 시도해주세요."}
        </p>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">주문번호 {order.orderNumber}</h3>
              <p className="mt-1 text-sm text-slate-500">주문일시 {new Date(order.createdAt).toLocaleString("ko-KR")}</p>
            </div>
            <p className="text-right text-sm text-slate-500">
              총 주문금액
              <span className="mt-1 block text-xl font-semibold text-slate-900">₩{numberFormatter.format(order.totalPrice)}</span>
            </p>
          </div>

          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <OrderStatusTimeline status={order.status} />
            <p className="mt-3 text-sm font-medium text-slate-900">현재 상태: {getOrderStatusLabel(order.status)}</p>
          </div>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-sm">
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
                  <tr key={item.id} className="border-b border-slate-100 text-slate-700 last:border-b-0">
                    <td className="py-3 font-medium text-slate-900">{item.productName}</td>
                    <td className="py-3">{item.optionValue}</td>
                    <td className="py-3 text-center">{item.quantity}</td>
                    <td className="py-3 text-right">₩{numberFormatter.format(item.unitPrice * item.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>

        <div className="space-y-5">
          <article className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-lg font-semibold text-slate-900">주문자 / 배송 정보</h3>

            <div className="space-y-2 text-sm text-slate-600">
              <p className="flex justify-between border-b border-slate-100 pb-2">
                <span>수령인</span>
                <span className="text-slate-900">{order.recipientName ?? "-"}</span>
              </p>
              <p className="flex justify-between border-b border-slate-100 pb-2">
                <span>연락처</span>
                <span className="text-slate-900">{order.recipientPhone ?? "-"}</span>
              </p>
              <p className="flex justify-between border-b border-slate-100 pb-2">
                <span>결제수단</span>
                <span className="text-slate-900">{toPaymentMethodLabel(order.paymentMethod)}</span>
              </p>
              <p className="flex justify-between gap-3">
                <span>배송지</span>
                <span className="text-right text-slate-900">{order.shippingAddress ?? "-"}</span>
              </p>
            </div>

            <form action={updateOrderStatusAction.bind(null, order.id)} className="space-y-3 border-t border-slate-200 pt-4">
              {order.requestReason ? (
                <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  접수 사유: {order.requestReason}
                  {order.requestedFromStatus ? ` (요청 시 상태: ${getOrderStatusLabel(order.requestedFromStatus)})` : ""}
                </p>
              ) : null}
              <div className="space-y-1">
                <label htmlFor="status" className="text-xs text-slate-500">
                  주문 상태 변경
                </label>
                <select
                  id="status"
                  name="status"
                  defaultValue={order.status}
                  className="h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-700 outline-none focus:border-slate-500"
                >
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
                <label htmlFor="cancelReason" className="text-xs text-slate-500">
                  사유 입력 (취소요청/주문취소/환불요청/환불거절 선택 시 필수)
                </label>
                <textarea
                  id="cancelReason"
                  name="cancelReason"
                  placeholder="예: 고객 요청으로 주문 취소"
                  rows={3}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 outline-none focus:border-slate-500"
                />
              </div>

              <button type="submit" className="h-10 w-full rounded-md bg-slate-900 px-4 text-sm font-medium text-white hover:bg-black">
                상태 저장
              </button>
            </form>

            <form action={updateOrderTrackingAction.bind(null, order.id)} className="space-y-3 border-t border-slate-200 pt-4">
              <h4 className="text-sm font-semibold text-slate-900">운송장 입력</h4>
              <p className="text-xs text-slate-500">운송장을 등록하면 주문 상태가 자동으로 배송중으로 변경됩니다.</p>
              <div className="space-y-1">
                <label htmlFor="shippingCarrier" className="text-xs text-slate-500">
                  택배사
                </label>
                <input
                  id="shippingCarrier"
                  name="shippingCarrier"
                  defaultValue={order.shippingCarrier ?? ""}
                  placeholder="예: CJ대한통운"
                  className="h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-700 outline-none focus:border-slate-500"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="trackingNumber" className="text-xs text-slate-500">
                  운송장번호
                </label>
                <input
                  id="trackingNumber"
                  name="trackingNumber"
                  defaultValue={order.trackingNumber ?? ""}
                  placeholder="예: 1234-5678-9012"
                  className="h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-700 outline-none focus:border-slate-500"
                />
              </div>
              <button type="submit" className="h-10 w-full rounded-md bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700">
                운송장 저장 + 배송중 처리
              </button>
              {order.shippedAt ? <p className="text-xs text-slate-500">최근 출고등록: {new Date(order.shippedAt).toLocaleString("ko-KR")}</p> : null}
              {trackingUrl ? (
                <a
                  href={trackingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-9 items-center justify-center rounded-md border border-slate-300 px-3 text-xs text-slate-700 hover:bg-slate-100"
                >
                  현재 운송장 배송조회
                </a>
              ) : null}
            </form>
          </article>

          <article className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-lg font-semibold text-slate-900">상태 변경 이력</h3>

            {history.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">아직 기록된 상태 변경 이력이 없습니다.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {history.map((item) => (
                  <li key={item.id} className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    <p className="font-medium text-slate-900">
                      {getOrderStatusLabel(item.fromStatus)} → {getOrderStatusLabel(item.toStatus)}
                    </p>
                    {item.cancelReason ? <p className="mt-1 text-rose-600">사유: {item.cancelReason}</p> : null}
                    <p className="mt-1">
                      변경자: {item.changedByEmail ?? "알 수 없음"} · {new Date(item.createdAt).toLocaleString("ko-KR")}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </article>
        </div>
      </div>
    </section>
  );
}
