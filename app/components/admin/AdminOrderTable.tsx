import Link from "next/link";
import AdminInlineOrderStatusFields from "@/app/components/admin/AdminInlineOrderStatusFields";
import type { AdminOrderListItem } from "@/lib/admin";

type AdminOrderTableProps = {
  orders: AdminOrderListItem[];
  onStatusUpdate: (orderId: string, formData: FormData) => Promise<void>;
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

export default function AdminOrderTable({ orders, onStatusUpdate }: AdminOrderTableProps) {
  if (orders.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center">
        <p className="text-sm text-slate-500">조건에 맞는 주문이 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full min-w-[1120px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-white text-left text-slate-500">
            <th className="px-4 py-3 font-medium">주문번호</th>
            <th className="px-4 py-3 font-medium">주문상태</th>
            <th className="px-4 py-3 text-right font-medium">총 주문금액</th>
            <th className="px-4 py-3 font-medium">수령인</th>
            <th className="px-4 py-3 font-medium">결제수단</th>
            <th className="px-4 py-3 font-medium">요청사유</th>
            <th className="px-4 py-3 text-right font-medium">주문일시</th>
            <th className="px-4 py-3 text-center font-medium">액션</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id} className="border-b border-slate-100 text-slate-700 last:border-b-0">
              <td className="px-4 py-3">
                <Link href={`/admin/orders/${order.id}`} className="font-medium text-slate-900 underline-offset-2 hover:underline">
                  {order.orderNumber}
                </Link>
              </td>
              <td className="px-4 py-3">
                <form action={onStatusUpdate.bind(null, order.id)} className="inline-flex items-center gap-2">
                  <AdminInlineOrderStatusFields orderNumber={order.orderNumber} defaultStatus={order.status} />
                </form>
              </td>
              <td className="px-4 py-3 text-right font-medium text-slate-900">₩{numberFormatter.format(order.totalPrice)}</td>
              <td className="px-4 py-3">{order.recipientName ?? "-"}</td>
              <td className="px-4 py-3">{toPaymentMethodLabel(order.paymentMethod)}</td>
              <td className="px-4 py-3 text-xs text-slate-500">{order.requestReason ? order.requestReason : "-"}</td>
              <td className="px-4 py-3 text-right text-xs text-slate-500">{new Date(order.createdAt).toLocaleString("ko-KR")}</td>
              <td className="px-4 py-3 text-center">
                <Link href={`/admin/orders/${order.id}`} className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50">
                  상세 보기
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
