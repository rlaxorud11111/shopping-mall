import Link from "next/link";
import AdminStatCard from "@/app/components/admin/AdminStatCard";
import { getOrderStatusLabel } from "@/lib/order";
import { getAdminDashboardStats, getRecentAdminOrders, getRecentAdminProducts } from "@/lib/admin";

const numberFormatter = new Intl.NumberFormat("ko-KR");

export default async function AdminHomePage() {
  const [stats, recentOrders, recentProducts] = await Promise.all([
    getAdminDashboardStats(),
    getRecentAdminOrders(5),
    getRecentAdminProducts(5),
  ]);

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900">운영 대시보드</h2>
        <p className="mt-1 text-sm text-slate-500">전체 운영 지표와 최근 활동을 확인할 수 있습니다.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStatCard label="전체 상품 수" value={`${numberFormatter.format(stats.totalProducts)}개`} />
        <AdminStatCard label="전체 주문 수" value={`${numberFormatter.format(stats.totalOrders)}건`} />
        <AdminStatCard label="결제대기 주문 수" value={`${numberFormatter.format(stats.pendingOrders)}건`} helper="status = pending" />
        <AdminStatCard label="누적 주문 금액" value={`₩${numberFormatter.format(stats.totalOrderAmount)}`} />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">최근 주문 5건</h3>
            <Link href="/admin/orders" className="text-xs text-slate-500 underline-offset-2 hover:underline">
              전체 보기
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <p className="text-sm text-slate-500">최근 주문이 없습니다.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-500">
                    <th className="py-2 font-medium">주문번호</th>
                    <th className="py-2 font-medium">상태</th>
                    <th className="py-2 text-right font-medium">총 금액</th>
                    <th className="py-2 text-right font-medium">주문일시</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="border-b border-slate-100 text-slate-700">
                      <td className="py-3">
                        <Link href={`/admin/orders/${order.id}`} className="font-medium text-slate-900 underline-offset-2 hover:underline">
                          {order.orderNumber}
                        </Link>
                      </td>
                      <td className="py-3">{getOrderStatusLabel(order.status)}</td>
                      <td className="py-3 text-right">₩{numberFormatter.format(order.totalPrice)}</td>
                      <td className="py-3 text-right text-xs text-slate-500">{new Date(order.createdAt).toLocaleString("ko-KR")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">최근 등록 상품 5건</h3>
            <Link href="/admin/products" className="text-xs text-slate-500 underline-offset-2 hover:underline">
              전체 보기
            </Link>
          </div>

          {recentProducts.length === 0 ? (
            <p className="text-sm text-slate-500">최근 등록된 상품이 없습니다.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-500">
                    <th className="py-2 font-medium">상품명</th>
                    <th className="py-2 font-medium">브랜드</th>
                    <th className="py-2 text-right font-medium">가격</th>
                    <th className="py-2 text-right font-medium">생성일</th>
                  </tr>
                </thead>
                <tbody>
                  {recentProducts.map((product) => (
                    <tr key={product.id} className="border-b border-slate-100 text-slate-700">
                      <td className="py-3">
                        <Link href={`/admin/products/${product.id}`} className="font-medium text-slate-900 underline-offset-2 hover:underline">
                          {product.name}
                        </Link>
                      </td>
                      <td className="py-3">{product.brand}</td>
                      <td className="py-3 text-right">₩{numberFormatter.format(product.price)}</td>
                      <td className="py-3 text-right text-xs text-slate-500">{new Date(product.createdAt).toLocaleDateString("ko-KR")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
      </div>
    </section>
  );
}