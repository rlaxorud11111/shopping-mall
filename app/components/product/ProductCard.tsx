import Link from "next/link";
import type { UiProduct } from "@/lib/products";
import ProductCardMeta from "@/app/components/product/ProductCardMeta";

type ProductCardProps = Pick<
  UiProduct,
  "id" | "brand" | "name" | "priceLabel" | "salePriceLabel" | "sizeRange" | "badge" | "image" | "reviewCount" | "subcategory" | "keyword"
>;

export default function ProductCard({ id, brand, name, priceLabel, salePriceLabel, sizeRange, badge, image, reviewCount, subcategory, keyword }: ProductCardProps) {
  const displayBadge = badge ?? (salePriceLabel ? "SALE" : "NEW");
  const categoryLabel = subcategory || keyword;
  return (
    <article className="group">
      <Link href={`/products/${id}`} className="block">
        <div className="relative overflow-hidden bg-slate-100">
          <span className="absolute left-2 top-2 z-10 rounded-sm bg-black px-2 py-1 text-[10px] font-medium tracking-[0.08em] text-white">{displayBadge}</span>

          <div className="aspect-[3/3.6] overflow-hidden">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt={name} className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.01]" />
            ) : (
              <div className="flex h-full items-center justify-center bg-slate-100 text-[10px] tracking-[0.08em] text-slate-400">NO IMAGE</div>
            )}
          </div>
        </div>

        <div className="mt-2.5">
          <p className="text-[10px] font-medium tracking-[0.12em] text-slate-500">{brand}</p>
          <h2 className="mt-1 text-[13px] font-normal leading-5 text-slate-900">{name}</h2>

          <div className="mt-1 flex items-center gap-2">
            {salePriceLabel ? <span className="text-[11px] text-slate-400 line-through">{priceLabel}</span> : null}
            <p className="text-[16px] font-semibold text-slate-900">{salePriceLabel ?? priceLabel}</p>
          </div>

          <ProductCardMeta sizeRange={sizeRange} reviewCount={reviewCount} categoryLabel={categoryLabel} />
        </div>
      </Link>
    </article>
  );
}
