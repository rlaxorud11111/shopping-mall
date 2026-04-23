import Link from "next/link";
import AdminProductTable from "@/app/components/admin/AdminProductTable";
import { getAdminProductCategories, getAdminProducts } from "@/lib/admin";

type AdminProductsPageProps = {
  searchParams: Promise<{
    q?: string;
    category?: string;
    visibility?: string;
    sort?: string;
  }>;
};

export default async function AdminProductsPage({ searchParams }: AdminProductsPageProps) {
  const resolvedSearchParams = await searchParams;

  const q = resolvedSearchParams.q?.trim() ?? "";
  const category = resolvedSearchParams.category?.trim() || "all";
  const visibility = resolvedSearchParams.visibility?.trim() || "all";
  const sort = resolvedSearchParams.sort?.trim() || "newest";

  const [products, categories] = await Promise.all([
    getAdminProducts({ q, category, visibility, sort }),
    getAdminProductCategories(),
  ]);

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">상품 관리</h2>
          <p className="mt-1 text-sm text-slate-500">상품 검색, 카테고리/노출 필터, 정렬 기준으로 상품 목록을 확인할 수 있습니다.</p>
        </div>
        <Link href="/admin/products/new" className="inline-flex h-10 items-center rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-black">
          상품 등록
        </Link>
      </div>

      <form className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-[1fr_180px_160px_180px_auto] md:items-end">
        <div className="space-y-1">
          <label htmlFor="q" className="text-xs text-slate-500">
            상품명 검색
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="상품명을 입력하세요"
            className="h-12 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-900"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="category" className="text-xs text-slate-500">
            카테고리
          </label>
          <select
            id="category"
            name="category"
            defaultValue={category}
            className="h-12 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-900"
          >
            <option value="all">전체</option>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="visibility" className="text-xs text-slate-500">
            노출 여부
          </label>
          <select
            id="visibility"
            name="visibility"
            defaultValue={visibility}
            className="h-12 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-900"
          >
            <option value="all">전체</option>
            <option value="visible">노출중</option>
            <option value="hidden">숨김</option>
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
            <option value="newest">최신순</option>
            <option value="price-asc">가격 낮은순</option>
            <option value="price-desc">가격 높은순</option>
            <option value="popular">인기순</option>
          </select>
        </div>

        <button type="submit" className="h-12 rounded-xl bg-slate-950 px-4 text-sm font-medium text-white hover:bg-slate-900">
          적용
        </button>
      </form>

      <AdminProductTable products={products} />
    </section>
  );
}