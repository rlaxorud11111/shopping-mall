"use client";

import { useEffect, useMemo, useState } from "react";
import ProductCard from "@/app/components/product/ProductCard";
import type { UiProduct } from "@/lib/products";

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

  const extendedItems = useMemo(() => [...featuredItems, ...featuredItems.slice(0, VISIBLE_COUNT)], [featuredItems]);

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
    <section className="space-y-5 py-12">
      <div className="relative text-center">
        <p className="text-[10px] font-medium tracking-[0.14em] text-slate-400">신상품</p>
        <h2 className="mt-1 text-base font-semibold tracking-[0.08em] text-slate-900">NEW ITEMS</h2>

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

      <div className="overflow-hidden py-1">
        <div
          className={`flex ${withTransition ? "transition-transform duration-500" : ""}`}
          style={{ transform: `translateX(-${(index * 100) / VISIBLE_COUNT}%)` }}
          onTransitionEnd={handleTransitionEnd}
        >
          {extendedItems.map((item, idx) => (
            <article key={`${item.id}-${idx}`} className="w-1/4 shrink-0 px-1.5">
              <ProductCard {...item} badge={item.badge ?? "NEW"} />
            </article>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-center gap-1.5 pt-0.5">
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
            className={`h-[3px] rounded-full transition-all ${dotIndex === (index % pageCount) ? "w-7 bg-slate-900" : "w-4 bg-slate-300"}`}
            aria-label={`${dotIndex + 1}번 인기상품으로 이동`}
          />
        ))}
      </div>
    </section>
  );
}
