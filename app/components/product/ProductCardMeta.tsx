import { toKoreanCategoryLabel } from "@/lib/products";

type ProductCardMetaProps = {
  sizeRange: string;
  reviewCount: number;
  rating: number;
  categoryLabel: string;
};

export default function ProductCardMeta({ sizeRange, reviewCount, rating, categoryLabel }: ProductCardMetaProps) {
  const styleLabel = toKoreanCategoryLabel(categoryLabel);

  return (
    <div className="mt-2 space-y-1 text-[11px] text-slate-500">
      <p className="flex items-center gap-1.5">
        <span className="text-slate-700">★ {rating.toFixed(1)}</span>
        <span className="text-slate-300">|</span>
        <span>리뷰 {reviewCount.toLocaleString("ko-KR")}</span>
      </p>
      <p className="flex items-center gap-1.5">
        <span>{styleLabel}</span>
        <span className="text-slate-300">|</span>
        <span>{sizeRange}</span>
      </p>
    </div>
  );
}
