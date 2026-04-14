import Link from "next/link";
import type { UiProduct } from "@/lib/products";
import ProductCardMeta from "@/app/components/product/ProductCardMeta";

type ProductCardProps = Pick<
  UiProduct,
  "id" | "brand" | "name" | "priceLabel" | "salePriceLabel" | "sizeRange" | "badge" | "image" | "reviewCount" | "rating" | "subcategory" | "keyword"
>;

export default function ProductCard({
  id,
  brand,
  name,
  priceLabel,
  salePriceLabel,
  sizeRange,
  badge,
  image,
  reviewCount,
  rating,
  subcategory,
  keyword,
}: ProductCardProps) {
  const displayBadge = badge ?? (salePriceLabel ? "SALE" : "NEW");
  const categoryLabel = subcategory || keyword;

  return (
    <article className="group">
      <Link href={`/products/${id}`} className="block space-y-3">
        <div className="relative overflow-hidden rounded-sm bg-slate-100/70">
          <span className="absolute left-2 top-2 z-10 rounded bg-black/90 px-2 py-[3px] text-[9px] font-medium tracking-[0.12em] text-white">
            {displayBadge}
          </span>

          <div className="aspect-[3/3.75] overflow-hidden">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt={name} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.015]" />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-slate-100 text-center">
                <div className="h-10 w-10 rounded-full border border-slate-300/80" />
                <p className="mt-2 text-[10px] tracking-[0.16em] text-slate-400">MOZAE SELECT</p>
              </div>
            )}
          </div>
        </div>

        <div>
          <p className="text-[10px] font-medium tracking-[0.12em] text-slate-400">{brand}</p>
          <h2 className="mt-1 line-clamp-2 text-[14px] font-normal leading-5 text-slate-900">{name}</h2>

          <div className="mt-1.5 flex items-center gap-2">
            {salePriceLabel ? <span className="text-[11px] text-slate-400 line-through">{priceLabel}</span> : null}
            <p className="text-[16px] font-semibold tracking-[-0.01em] text-slate-900">{salePriceLabel ?? priceLabel}</p>
          </div>

          <ProductCardMeta sizeRange={sizeRange} reviewCount={reviewCount} rating={rating} categoryLabel={categoryLabel} />
        </div>
      </Link>
    </article>
  );
}
