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
    <div className="mt-1.5 space-y-0.5 text-[11px] text-slate-500">
      <p className="flex items-center gap-1.5">
        <span className="text-slate-700">★ {rating.toFixed(1)}</span>
        <span className="text-slate-300">|</span>
        <span>리뷰 {reviewCount.toLocaleString("ko-KR")}</span>
      </p>
      <p className="truncate text-[10px] text-slate-400">
        {styleLabel} · {sizeRange}
      </p>
    </div>
  );
}
