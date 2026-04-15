import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminMemberOrders, getAdminMembers } from "@/lib/admin";
import { getOrderStatusLabel } from "@/lib/order";

type AdminMemberDetailPageProps = {
  params: Promise<{ id: string }>;
};

const numberFormatter = new Intl.NumberFormat("ko-KR");

export default async function AdminMemberDetailPage({ params }: AdminMemberDetailPageProps) {
  const { id } = await params;

  const [members, orders] = await Promise.all([getAdminMembers(), getAdminMemberOrders(id, 10)]);
  const member = members.find((item) => item.id === id);

  if (!member) {
    notFound();
  }

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">회원 주문 내역</h2>
          <p className="mt-1 text-sm text-slate-500">최근 주문 10건을 조회합니다.</p>
        </div>
        <Link href="/admin/members" className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100">
          회원 목록으로
        </Link>
      </div>

      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="text-base font-semibold text-slate-900">회원 정보</h3>
        <div className="mt-3 grid gap-2 text-sm text-slate-600">
          <p className="flex justify-between border-b border-slate-100 pb-2">
            <span>이름</span>
            <span className="text-slate-900">{member.displayName}</span>
          </p>
          <p className="flex justify-between border-b border-slate-100 pb-2">
            <span>이메일</span>
            <span className="text-slate-900">{member.email}</span>
          </p>
          <p className="flex justify-between border-b border-slate-100 pb-2">
            <span>권한</span>
            <span className="text-slate-900">{member.role}</span>
          </p>
          <p className="flex justify-between border-b border-slate-100 pb-2">
            <span>주문 건수</span>
            <span className="text-slate-900">{numberFormatter.format(member.totalOrders)}건</span>
          </p>
          <p className="flex justify-between">
            <span>누적 주문금액</span>
            <span className="text-slate-900">₩{numberFormatter.format(member.totalOrderAmount)}</span>
          </p>
        </div>
      </article>

      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="text-base font-semibold text-slate-900">최근 주문 10건</h3>

        {orders.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">주문 내역이 없습니다.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-500">
                  <th className="py-3 font-medium">주문번호</th>
                  <th className="py-3 font-medium">상태</th>
                  <th className="py-3 text-right font-medium">총 주문금액</th>
                  <th className="py-3 text-right font-medium">주문일시</th>
                  <th className="py-3 text-center font-medium">상세</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id} className="border-b border-slate-100 text-slate-700 last:border-b-0">
                    <td className="py-3 font-medium text-slate-900">{order.orderNumber}</td>
                    <td className="py-3">{getOrderStatusLabel(order.status)}</td>
                    <td className="py-3 text-right">₩{numberFormatter.format(order.totalPrice)}</td>
                    <td className="py-3 text-right text-xs text-slate-500">{new Date(order.createdAt).toLocaleString("ko-KR")}</td>
                    <td className="py-3 text-center">
                      <Link href={`/admin/orders/${order.id}`} className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50">
                        주문 상세
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>
    </section>
  );
}
