"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";
import {
  canRequestOrderCancellation,
  canRequestOrderRefund,
  getMyOrderById,
  getOrderStatusLabel,
  isOrderRequestPending,
  requestMyOrderCancellation,
  requestMyOrderRefund,
  type UserOrderDetail,
} from "@/lib/order";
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

const STATUS_HELPER_TEXT: Record<string, string> = {
  pending: "결제 확인 후 상품 준비가 시작됩니다.",
  paid: "결제가 확인되어 상품 준비가 진행 중입니다.",
  preparing: "상품 검수 및 출고 준비가 진행 중입니다.",
  shipping: "상품이 출고되어 배송이 진행 중입니다.",
  delivered: "배송이 완료되었습니다. 구매해주셔서 감사합니다.",
  cancel_requested: "취소 요청이 접수되었습니다. 관리자 확인 후 처리됩니다.",
  cancelled: "주문이 취소되었습니다.",
  refund_requested: "환불 요청이 접수되었습니다. 관리자 확인 후 처리됩니다.",
  refund_completed: "환불 처리가 완료되었습니다.",
  refund_rejected: "환불 요청이 거절되었습니다. 상세 사유는 고객센터로 문의해주세요.",
};

export default function OrderDetailPage({ params }: OrderDetailPageProps) {
  const router = useRouter();
  const [orderId, setOrderId] = useState("");
  const [order, setOrder] = useState<UserOrderDetail | null>(null);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [requestType, setRequestType] = useState<"cancel" | "refund" | null>(null);
  const [requestReason, setRequestReason] = useState("");
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);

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

  const canCancelOrder = order ? canRequestOrderCancellation(order.status) : false;
  const canRefundOrder = order ? canRequestOrderRefund(order.status) : false;
  const isRequestPending = order ? isOrderRequestPending(order.status) : false;
  const trackingUrl = order ? buildTrackingUrl(order.shippingCarrier, order.trackingNumber) : null;

  const openRequestModal = (type: "cancel" | "refund") => {
    setActionError("");
    setRequestReason("");
    setRequestType(type);
  };

  const closeRequestModal = () => {
    if (isSubmittingRequest) return;
    setRequestType(null);
    setRequestReason("");
  };

  const handleSubmitRequest = async () => {
    if (!order || !requestType) return;

    const reason = requestReason.trim();
    if (reason.length < 2) {
      setActionError(`${requestType === "cancel" ? "취소" : "환불"} 사유를 2자 이상 입력해주세요.`);
      return;
    }

    try {
      setIsSubmittingRequest(true);
      setActionError("");

      if (requestType === "cancel") {
        await requestMyOrderCancellation(order.id, reason);
      } else {
        await requestMyOrderRefund(order.id, reason);
      }

      const refreshed = await getMyOrderById(order.id);

      if (!refreshed) {
        setActionError("주문 정보를 다시 불러오지 못했습니다.");
        return;
      }

      setOrder(refreshed);
      setRequestType(null);
      setRequestReason("");
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "요청 처리 중 오류가 발생했습니다.";
      setActionError(message);
    } finally {
      setIsSubmittingRequest(false);
    }
  };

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

      {actionError ? <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{actionError}</p> : null}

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
                <div className="mt-3 flex justify-end gap-2">
                  {canCancelOrder ? (
                    <button
                      type="button"
                      onClick={() => openRequestModal("cancel")}
                      className="inline-flex h-9 items-center rounded-md border border-rose-300 px-3 text-sm text-rose-700 hover:bg-rose-50"
                    >
                      결제취소 요청
                    </button>
                  ) : null}
                  {canRefundOrder ? (
                    <button
                      type="button"
                      onClick={() => openRequestModal("refund")}
                      className="inline-flex h-9 items-center rounded-md border border-indigo-300 px-3 text-sm text-indigo-700 hover:bg-indigo-50"
                    >
                      환불요청
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-700">
              <OrderStatusTimeline status={order.status} />
              <p className="font-medium text-slate-900">{getOrderStatusLabel(order.status)}</p>
              <p className="mt-1 text-slate-600">{STATUS_HELPER_TEXT[order.status] ?? "주문 상태를 확인해주세요."}</p>
              {order.requestReason ? (
                <p className="mt-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
                  요청 사유: {order.requestReason}
                  {order.requestedFromStatus ? ` (요청 시 상태: ${getOrderStatusLabel(order.requestedFromStatus)})` : ""}
                </p>
              ) : null}
              {isRequestPending ? <p className="mt-2 text-xs text-amber-600">이미 요청이 접수되어 관리자 처리 대기중입니다.</p> : null}
            </div>

            <div className="mt-5 grid gap-2 text-sm text-slate-600">
              <p className="flex justify-between border-b border-slate-100 pb-2">
                <span>주문일시</span>
                <span className="text-slate-900">{new Date(order.createdAt).toLocaleString("ko-KR")}</span>
              </p>
              <p className="flex justify-between border-b border-slate-100 pb-2">
                <span>결제수단</span>
                <span className="text-slate-900">{PAYMENT_METHOD_LABEL[order.paymentMethod ?? "pending"] ?? order.paymentMethod ?? "-"}</span>
              </p>
              <p className="flex justify-between border-b border-slate-100 pb-2">
                <span>택배사</span>
                <span className="text-slate-900">{order.shippingCarrier ?? "-"}</span>
              </p>
              <p className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span>운송장번호</span>
                <span className="flex items-center gap-2 text-slate-900">
                  <span>{order.trackingNumber ?? "-"}</span>
                  {trackingUrl ? (
                    <a
                      href={trackingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-100"
                    >
                      배송조회
                    </a>
                  ) : null}
                </span>
              </p>
              <p className="flex justify-between">
                <span>출고등록일시</span>
                <span className="text-slate-900">{order.shippedAt ? new Date(order.shippedAt).toLocaleString("ko-KR") : "-"}</span>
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

      {requestType ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-lg">
            <h2 className="text-lg font-semibold text-slate-900">{requestType === "cancel" ? "결제취소 요청" : "환불요청"}</h2>
            <p className="mt-1 text-sm text-slate-600">
              {requestType === "cancel"
                ? "결제취소 요청을 접수합니다. 요청 사유를 입력해주세요."
                : "환불요청을 접수합니다. 요청 사유를 입력해주세요."}
            </p>

            <div className="mt-4 space-y-1">
              <label htmlFor="requestReason" className="text-xs text-slate-500">
                {requestType === "cancel" ? "취소 사유" : "환불 사유"} (2자 이상)
              </label>
              <textarea
                id="requestReason"
                value={requestReason}
                onChange={(event) => {
                  setRequestReason(event.target.value);
                  if (actionError) setActionError("");
                }}
                rows={4}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 outline-none focus:border-slate-500"
                placeholder={requestType === "cancel" ? "예: 실수로 주문했습니다" : "예: 제품 하자로 환불 요청합니다"}
              />
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeRequestModal}
                disabled={isSubmittingRequest}
                className="h-9 rounded-md border border-slate-300 px-3 text-sm text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:bg-slate-100"
              >
                닫기
              </button>
              <button
                type="button"
                onClick={handleSubmitRequest}
                disabled={isSubmittingRequest}
                className="h-9 rounded-md bg-slate-900 px-3 text-sm text-white hover:bg-black disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {isSubmittingRequest ? "요청 처리중..." : requestType === "cancel" ? "결제취소 요청" : "환불요청"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}