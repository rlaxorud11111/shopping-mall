"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toKoreanCategoryLabel, type UiProduct } from "@/lib/products";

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
    return <p className="text-center text-sm text-slate-500">No best items in this category yet.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={handlePrev}
          className="rounded-full border border-slate-300 bg-white p-2 text-slate-700 transition hover:bg-slate-100 disabled:opacity-40"
          disabled={!canSlide}
          aria-label="Previous best items"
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
          aria-label="Next best items"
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
            <article key={`${item.id}-${idx}`} className="group w-1/4 shrink-0 px-2">
              <Link href={`/products/${item.id}`} className="block">
                <div className="relative overflow-hidden bg-slate-100">
                  <span className="absolute left-2 top-2 z-10 rounded bg-black px-2 py-1 text-[10px] font-medium tracking-wide text-white">BEST</span>
                  <div className="aspect-[3/4] overflow-hidden transition duration-300 group-hover:scale-[1.02]">
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-center">
                        <p className="text-[11px] font-semibold tracking-[0.16em] text-slate-500">CURATED BEST</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-3">
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-slate-500">{item.brand}</p>
                  <h3 className="mt-1 text-sm font-medium leading-5 text-slate-900">{item.name}</h3>
                  <p className="mt-1 text-lg font-semibold text-slate-900">{item.priceLabel}</p>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                    <span>리뷰 {item.reviewCount}</span>
                    <span>{toKoreanCategoryLabel(item.subcategory || item.keyword)}</span>
                  </div>
                </div>
              </Link>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
