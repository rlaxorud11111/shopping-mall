import Link from "next/link";
import AdminStatusBadge from "@/app/components/admin/AdminStatusBadge";
import type { AdminProductListItem } from "@/lib/admin";
import { toKoreanCategoryLabel } from "@/lib/products";

type AdminProductTableProps = {
  products: AdminProductListItem[];
};

const numberFormatter = new Intl.NumberFormat("ko-KR");

export default function AdminProductTable({ products }: AdminProductTableProps) {
  if (products.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center">
        <p className="text-sm text-slate-500">조건에 맞는 상품이 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full min-w-[900px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-white text-left text-slate-500">
            <th className="px-4 py-3 font-medium">상품명</th>
            <th className="px-4 py-3 font-medium">브랜드</th>
            <th className="px-4 py-3 font-medium">카테고리</th>
            <th className="px-4 py-3 text-right font-medium">가격</th>
            <th className="px-4 py-3 text-center font-medium">노출 여부</th>
            <th className="px-4 py-3 text-right font-medium">생성일</th>
            <th className="px-4 py-3 text-center font-medium">액션</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id} className="border-b border-slate-100 text-slate-700 last:border-b-0">
              <td className="px-4 py-3">
                <Link href={`/admin/products/${product.id}`} className="font-medium text-slate-900 underline-offset-2 hover:underline">
                  {product.name}
                </Link>
              </td>
              <td className="px-4 py-3">{product.brand}</td>
              <td className="px-4 py-3">{toKoreanCategoryLabel(product.category)}</td>
              <td className="px-4 py-3 text-right">₩{numberFormatter.format(product.price)}</td>
              <td className="px-4 py-3 text-center">
                <AdminStatusBadge visible={product.isVisible} />
              </td>
              <td className="px-4 py-3 text-right text-xs text-slate-500">{new Date(product.createdAt).toLocaleDateString("ko-KR")}</td>
              <td className="px-4 py-3 text-center">
                <Link href={`/admin/products/${product.id}`} className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50">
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
