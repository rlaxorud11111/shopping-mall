import Link from "next/link";
import ProductCard from "@/app/components/product/ProductCard";
import BestItemsSlider from "@/app/components/products/BestItemsSlider";
import { megaMenuGroups } from "@/app/data/categories";
import { getProducts } from "@/lib/products";

type ProductsPageProps = {
  searchParams?: Promise<{ category?: string; subcategory?: string; sort?: string }>;
};

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const currentCategory = params?.category;
  const currentSubcategory = params?.subcategory;
  const currentSort = params?.sort;

  const filteredProducts = await getProducts({
    category: currentCategory,
    subcategory: currentSubcategory,
    sort: currentSort,
  });

  const uniqueProducts = Array.from(new Map(filteredProducts.map((product) => [product.id, product])).values());

  const selectedCategory = megaMenuGroups.find((group) => group.slug === currentCategory);
  const selectedSubcategory = selectedCategory?.items.find((item) => item.slug === currentSubcategory);

  const bestItems = uniqueProducts.filter((product) => product.isBest === true);
  const normalItems = uniqueProducts.filter((product) => product.isBest === false);

  const sortOptions = [
    { label: "신상품", value: "new" },
    { label: "인기상품", value: "popular" },
    { label: "낮은가격", value: "low-price" },
    { label: "높은가격", value: "high-price" },
    { label: "리뷰", value: "review" },
  ];

  return (
    <section className="space-y-10 bg-white pt-10 pb-6">
      <section className="space-y-5 pb-1">
        <div className="text-center">
          <h1 className="text-xl font-medium text-slate-900">{selectedCategory?.title ?? "전체 상품"}</h1>

          {selectedCategory ? (
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs">
              {selectedCategory.items.map((item, index) => (
                <div key={item.slug} className="flex items-center gap-2">
                  <Link
                    href={`/products?category=${selectedCategory.slug}&subcategory=${item.slug}`}
                    className={`transition-colors hover:text-slate-900 ${
                      selectedSubcategory?.slug === item.slug ? "font-semibold text-slate-900" : "text-slate-500"
                    }`}
                  >
                    {item.label}
                  </Link>
                  {index < selectedCategory.items.length - 1 ? <span className="text-slate-300">|</span> : null}
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 text-xs">
          <p className="text-slate-500">총 {uniqueProducts.length}개 상품</p>

          <div className="flex flex-wrap items-center gap-2 text-slate-500">
            {sortOptions.map((option, index) => {
              const href = `/products?${new URLSearchParams({
                ...(currentCategory ? { category: currentCategory } : {}),
                ...(currentSubcategory ? { subcategory: currentSubcategory } : {}),
                sort: option.value,
              }).toString()}`;
              const isActive = (currentSort ?? "new") === option.value;

              return (
                <div key={option.value} className="flex items-center gap-2">
                  <Link href={href} className={`transition-colors hover:text-slate-900 ${isActive ? "font-semibold text-slate-900" : ""}`}>
                    {option.label}
                  </Link>
                  {index < sortOptions.length - 1 ? <span className="text-slate-300">|</span> : null}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="space-y-2 py-3">
        <div className="text-center">
          <h2 className="text-base font-semibold tracking-[0.08em] text-slate-900">BEST 상품</h2>
        </div>
        <BestItemsSlider key={`${currentCategory ?? "all"}-${currentSubcategory ?? "all"}`} items={bestItems} />
      </section>

      <section className="space-y-4 py-3">
        <div className="grid grid-cols-2 gap-x-3 gap-y-16 md:grid-cols-3 xl:grid-cols-4">
          {normalItems.map((product) => (
            <ProductCard key={product.id} {...product} />
          ))}
        </div>
      </section>
    </section>
  );
}
