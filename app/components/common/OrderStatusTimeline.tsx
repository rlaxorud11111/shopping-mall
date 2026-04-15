import { getOrderStatusLabel } from "@/lib/order";

type OrderStatusTimelineProps = {
  status: string;
};

const ORDER_FLOW = ["pending", "paid", "preparing", "shipping", "delivered"] as const;

export default function OrderStatusTimeline({ status }: OrderStatusTimelineProps) {
  if (status === "cancel_requested") {
    return (
      <div className="rounded-lg border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-700">
        취소 요청이 접수되어 관리자 확인을 기다리는 상태입니다.
      </div>
    );
  }

  if (status === "cancelled") {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
        주문이 취소된 상태입니다. 자세한 내용은 고객센터로 문의해주세요.
      </div>
    );
  }

  if (status === "refund_requested") {
    return (
      <div className="rounded-lg border border-purple-200 bg-purple-50 px-4 py-3 text-sm text-purple-700">
        환불 요청이 접수되어 관리자 확인을 기다리는 상태입니다.
      </div>
    );
  }

  if (status === "refund_completed") {
    return (
      <div className="rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-700">
        환불 처리가 완료되었습니다.
      </div>
    );
  }

  if (status === "refund_rejected") {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        환불 요청이 거절된 상태입니다. 상세 사유는 고객센터로 문의해주세요.
      </div>
    );
  }

  const currentIndex = ORDER_FLOW.indexOf(status as (typeof ORDER_FLOW)[number]);

  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-500">주문 진행 상태</p>
      <ol className="flex flex-wrap items-center gap-2">
        {ORDER_FLOW.map((step, index) => {
          const isActive = currentIndex >= 0 && index <= currentIndex;
          const isCurrent = currentIndex === index;

          return (
            <li key={step} className="flex items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-1 text-xs ${
                  isCurrent ? "bg-slate-900 text-white" : isActive ? "bg-slate-200 text-slate-800" : "bg-slate-100 text-slate-400"
                }`}
              >
                {getOrderStatusLabel(step)}
              </span>
              {index < ORDER_FLOW.length - 1 ? <span className="text-slate-300">→</span> : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
