import { getOrderStatusLabel } from "@/lib/order";

type OrderStatusTimelineProps = {
  status: string;
};

const ORDER_FLOW = ["pending", "paid", "preparing", "shipping", "delivered"] as const;

export default function OrderStatusTimeline({ status }: OrderStatusTimelineProps) {
  if (status === "cancelled") {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
        주문이 취소된 상태입니다. 자세한 내용은 고객센터로 문의해주세요.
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
