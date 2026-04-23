import Link from "next/link";
import type { UiProduct } from "@/lib/products";
import ProductCardMeta from "@/app/components/product/ProductCardMeta";

type ProductCardProps = Pick<
  UiProduct,
  "id" | "brand" | "name" | "priceLabel" | "salePriceLabel" | "sizeRange" | "badge" | "image" | "hoverImage" | "reviewCount" | "rating" | "subcategory" | "keyword"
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
  hoverImage,
  reviewCount,
  rating,
  subcategory,
  keyword,
}: ProductCardProps) {
  const displayBadge = badge ?? (salePriceLabel ? "SALE" : "NEW");
  const categoryLabel = subcategory || keyword;

  return (
    <article className="group">
      <Link href={`/products/${id}`} className="block">
        <div className="relative overflow-hidden bg-slate-100">
          <span className="absolute left-2 top-2 z-10 rounded bg-black/90 px-2 py-[3px] text-[9px] font-medium tracking-[0.12em] text-white">
            {displayBadge}
          </span>

          <div className="relative aspect-[4/5] overflow-hidden">
            {image ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image}
                  alt={name}
                  className={`absolute inset-0 h-full w-full object-cover transition-all duration-300 ${
                    hoverImage ? "opacity-100 group-hover:opacity-0" : "opacity-100 group-hover:scale-[1.05]"
                  }`}
                />
                {hoverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={hoverImage}
                    alt={`${name} hover`}
                    className="absolute inset-0 h-full w-full object-cover opacity-0 transition-all duration-300 group-hover:opacity-100 group-hover:scale-[1.05]"
                  />
                ) : null}
              </>
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 text-center">
                <div className="h-10 w-10 rounded-full border border-slate-300/80" />
                <p className="mt-2 text-[10px] tracking-[0.16em] text-slate-400">MOZAE SELECT</p>
              </div>
            )}
          </div>
        </div>

        <div className="pt-4 space-y-2">
          <p className="text-[10px] font-medium tracking-[0.12em] text-slate-400">{brand}</p>
          <h2 className="line-clamp-2 text-[13px] font-normal leading-5 text-slate-900">{name}</h2>

          <div className="flex items-center gap-2">
            {salePriceLabel ? <span className="text-[11px] text-slate-400 line-through">{priceLabel}</span> : null}
            <p className="text-[15px] font-semibold tracking-[-0.01em] text-slate-900">{salePriceLabel ?? priceLabel}</p>
          </div>

          <ProductCardMeta sizeRange={sizeRange} reviewCount={reviewCount} rating={rating} categoryLabel={categoryLabel} />
        </div>
      </Link>
    </article>
  );
}
