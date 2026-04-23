"use client";

import { useMemo, useState } from "react";
import ProductCard from "@/app/components/product/ProductCard";
import { type UiProduct } from "@/lib/products";

type BestItemsSliderProps = {
  items: UiProduct[];
};

const VISIBLE_COUNT = 4;

export default function BestItemsSlider({ items }: BestItemsSliderProps) {
  const [index, setIndex] = useState(0);
  const [withTransition, setWithTransition] = useState(true);

  const canSlide = items.length > VISIBLE_COUNT;
  const loopSeedCount = Math.min(VISIBLE_COUNT, items.length);

  const extendedItems = useMemo(() => {
    if (!canSlide) return items;
    return [...items, ...items.slice(0, loopSeedCount)];
  }, [canSlide, items, loopSeedCount]);

  const handleNext = () => {
    if (!canSlide) return;
    setIndex((prev) => prev + 1);
    setWithTransition(true);
  };

  const handlePrev = () => {
    if (!canSlide) return;

    if (index === 0) {
      setWithTransition(false);
      setIndex(items.length);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setWithTransition(true);
          setIndex(items.length - 1);
        });
      });
      return;
    }

    setWithTransition(true);
    setIndex((prev) => prev - 1);
  };

  const handleTransitionEnd = () => {
    if (!canSlide) return;

    if (index >= items.length) {
      setWithTransition(false);
      setIndex(0);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setWithTransition(true);
        });
      });
    }
  };

  if (items.length === 0) {
    return <p className="text-center text-sm text-slate-500">BEST 상품이 아직 없습니다.</p>;
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-end gap-1.5">
        <button
          type="button"
          onClick={handlePrev}
          className="rounded-full border border-slate-300 bg-white p-2 text-slate-700 transition hover:bg-slate-100 disabled:opacity-40"
          disabled={!canSlide}
          aria-label="이전 BEST 상품"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <button
          type="button"
          onClick={handleNext}
          className="rounded-full bg-slate-900 p-2 text-white transition hover:bg-black disabled:opacity-40"
          disabled={!canSlide}
          aria-label="다음 BEST 상품"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </div>

      <div className="overflow-hidden">
        <div
          className={`flex ${withTransition ? "transition-transform duration-500" : ""}`}
          style={{ transform: `translateX(-${(index * 100) / VISIBLE_COUNT}%)` }}
          onTransitionEnd={handleTransitionEnd}
        >
          {extendedItems.map((item, idx) => (
            <article key={`${item.id}-${idx}`} className="w-1/4 shrink-0 px-1.5">
              <ProductCard {...item} badge={item.badge ?? "BEST"} />
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
