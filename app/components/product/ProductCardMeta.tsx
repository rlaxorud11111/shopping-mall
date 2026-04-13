import { toKoreanCategoryLabel } from "@/lib/products";

type ProductCardMetaProps = {
  sizeRange: string;
  reviewCount: number;
  categoryLabel: string;
};

export default function ProductCardMeta({ sizeRange, reviewCount, categoryLabel }: ProductCardMetaProps) {
  const styleLabel = toKoreanCategoryLabel(categoryLabel);

  return <p className="mt-1 text-[11px] text-slate-500">리뷰 {reviewCount} · 사이즈 {sizeRange} · {styleLabel}</p>;
}
