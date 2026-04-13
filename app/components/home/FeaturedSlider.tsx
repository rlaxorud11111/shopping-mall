"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toKoreanCategoryLabel, type UiProduct } from "@/lib/products";

type FeaturedSliderProps = {
  items: UiProduct[];
};

const VISIBLE_COUNT = 4;
const AUTO_DELAY = 4000;
const RESUME_DELAY = 10000;

export default function FeaturedSlider({ items }: FeaturedSliderProps) {
  const [index, setIndex] = useState(0);
  const [withTransition, setWithTransition] = useState(true);
  const [isAutoPlay, setIsAutoPlay] = useState(true);
  const [interactionCount, setInteractionCount] = useState(0);

  const featuredItems = items.slice(0, 8);

  const extendedItems = useMemo(() => {
    return [...featuredItems, ...featuredItems.slice(0, VISIBLE_COUNT)];
  }, [featuredItems]);

  const pageCount = featuredItems.length;

  useEffect(() => {
    if (!isAutoPlay || pageCount <= 1) return;

    const interval = setInterval(() => {
      setIndex((prev) => prev + 1);
      setWithTransition(true);
    }, AUTO_DELAY);

    return () => clearInterval(interval);
  }, [isAutoPlay, pageCount]);

  useEffect(() => {
    if (isAutoPlay) return;

    const timeout = setTimeout(() => {
      setIsAutoPlay(true);
    }, RESUME_DELAY);

    return () => clearTimeout(timeout);
  }, [isAutoPlay, interactionCount]);

  const handleNext = () => {
    setIsAutoPlay(false);
    setInteractionCount((prev) => prev + 1);
    setIndex((prev) => prev + 1);
    setWithTransition(true);
  };

  const handlePrev = () => {
    setIsAutoPlay(false);
    setInteractionCount((prev) => prev + 1);

    if (index === 0) {
      setWithTransition(false);
      setIndex(pageCount);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setWithTransition(true);
          setIndex(pageCount - 1);
        });
      });
      return;
    }

    setWithTransition(true);
    setIndex((prev) => prev - 1);
  };

  const handleTransitionEnd = () => {
    if (index >= pageCount) {
      setWithTransition(false);
      setIndex(0);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setWithTransition(true);
        });
      });
    }
  };

  if (featuredItems.length === 0) {
    return null;
  }

  return (
    <section className="space-y-6 py-16">
      <div className="relative text-center">
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">Weekly Selection</p>
        <h2 className="mt-2 text-[28px] font-semibold uppercase tracking-[0.14em] text-slate-900">NEW ARRIVALS</h2>
        <p className="mt-2 text-[13px] text-slate-500">매일 업데이트 되는 신상품 · 5일간 10% 할인</p>

        <div className="absolute right-0 top-1/2 hidden -translate-y-1/2 items-center gap-1.5 md:flex">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="이전 인기상품"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="다음 인기상품"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-white transition hover:bg-black"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        </div>
      </div>

      <div className="overflow-hidden">
        <div
          className={`flex ${withTransition ? "transition-transform duration-500" : ""}`}
          style={{ transform: `translateX(-${(index * 100) / VISIBLE_COUNT}%)` }}
          onTransitionEnd={handleTransitionEnd}
        >
          {extendedItems.map((item, idx) => (
            <article key={`${item.id}-${idx}`} className="group w-1/4 shrink-0 px-2.5">
              <Link href={`/products/${item.id}`} className="block">
                <div className="relative overflow-hidden bg-slate-100">
                  <span className="absolute left-3 top-3 z-10 rounded-sm bg-black px-2 py-1 text-[9px] font-semibold tracking-[0.12em] text-white">NEW</span>
                  <div className="aspect-[3/4] overflow-hidden transition duration-300 group-hover:scale-[1.02]">
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-center">
                        <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-500">OKKANE EDIT</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-2.5 px-0.5">
                  <h3 className="text-[13px] font-medium leading-5 text-slate-900">{item.name}</h3>
                  <p className="mt-1 text-[17px] font-semibold text-slate-900">{item.priceLabel}</p>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                    <span>리뷰 {item.reviewCount}</span>
                    <span>{toKoreanCategoryLabel(item.subcategory || item.keyword)}</span>
                  </div>
                </div>
              </Link>
            </article>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-center gap-1.5 pt-1">
        {featuredItems.map((_, dotIndex) => (
          <button
            key={dotIndex}
            type="button"
            onClick={() => {
              setIsAutoPlay(false);
              setInteractionCount((prev) => prev + 1);
              setWithTransition(true);
              setIndex(dotIndex);
            }}
            className={`h-[3px] rounded-full transition-all ${
              dotIndex === (index % pageCount) ? "w-7 bg-slate-900" : "w-4 bg-slate-300"
            }`}
            aria-label={`${dotIndex + 1}번 인기상품으로 이동`}
          />
        ))}
      </div>
    </section>
  );
}
