"use client";

import { useMemo, useState } from "react";

type ProductImageGalleryProps = {
  images: string[];
  productName: string;
  mainImage?: string | null;
};

export default function ProductImageGallery({ images, productName, mainImage }: ProductImageGalleryProps) {
  const normalizedImages = useMemo(() => {
    const unique = Array.from(new Set(images.filter((image) => image && image.trim().length > 0)));
    return unique;
  }, [images]);

  const initialIndex = useMemo(() => {
    if (!mainImage) return 0;
    const index = normalizedImages.findIndex((image) => image === mainImage);
    return index >= 0 ? index : 0;
  }, [mainImage, normalizedImages]);

  const [activeIndex, setActiveIndex] = useState(initialIndex);

  if (normalizedImages.length === 0) {
    return (
      <div className="mx-auto flex h-[680px] w-full max-w-[560px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white text-center lg:h-[860px]">
        <div className="h-12 w-12 rounded-full border border-slate-300/80" />
        <p className="mt-3 text-[11px] tracking-[0.16em] text-slate-400">PRODUCT IMAGE</p>
        <p className="mt-1 text-sm text-slate-400">등록된 대표 이미지가 없습니다.</p>
      </div>
    );
  }

  const activeImage = normalizedImages[activeIndex] ?? normalizedImages[0];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev === 0 ? normalizedImages.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev === normalizedImages.length - 1 ? 0 : prev + 1));
  };

  return (
    <div className="mx-auto w-full max-w-[560px] space-y-3">
      <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={activeImage} alt={productName} className="h-[680px] w-full object-cover lg:h-[860px]" />

        {normalizedImages.length > 1 ? (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="이전 이미지"
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-slate-800 transition-colors hover:bg-white"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="다음 이미지"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 text-slate-800 transition-colors hover:bg-white"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </button>
          </>
        ) : null}
      </div>

      <div className="grid grid-cols-5 gap-2">
        {normalizedImages.map((image, index) => (
          <button
            key={`${image}-${index}`}
            type="button"
            onClick={() => setActiveIndex(index)}
            className={`overflow-hidden rounded-lg border transition-colors ${
              index === activeIndex ? "border-slate-900" : "border-slate-200 hover:border-slate-400"
            }`}
            aria-label={`${index + 1}번 이미지 보기`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt={`${productName} 썸네일 ${index + 1}`} className="h-24 w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
}
