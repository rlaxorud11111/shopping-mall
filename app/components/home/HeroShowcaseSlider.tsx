"use client";

import { useEffect, useMemo, useState } from "react";

type HeroItem = {
  id: string | number;
  title: string;
  subtitle: string;
  image: string;
  linkUrl?: string | null;
};

const defaultHeroItems: HeroItem[] = [
  {
    id: 1,
    title: "PREMIUM COTTON T-SHIRT",
    subtitle: "Lightweight Essentials",
    image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80",
    linkUrl: "/products",
  },
  {
    id: 2,
    title: "MODERN DAILY LOOK",
    subtitle: "Relaxed Oversized Mood",
    image: "https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?auto=format&fit=crop&w=900&q=80",
    linkUrl: "/products",
  },
  {
    id: 3,
    title: "COOLING SUMMER PANTS",
    subtitle: "Clean Wide Silhouette",
    image: "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=900&q=80",
    linkUrl: "/products",
  },
  {
    id: 4,
    title: "URBAN MINIMAL JACKET",
    subtitle: "Seasonless Layering",
    image: "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=80",
    linkUrl: "/products",
  },
  {
    id: 5,
    title: "EASY DAILY SHIRT",
    subtitle: "Soft Touch Fabric",
    image: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=900&q=80",
    linkUrl: "/products",
  },
  {
    id: 6,
    title: "WIDE FIT DENIM LINE",
    subtitle: "Modern Street Mood",
    image: "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=80",
    linkUrl: "/products",
  },
];

const AUTO_DELAY = 4500;

function getVisibleCount() {
  if (typeof window === "undefined") return 3;
  if (window.innerWidth >= 1280) return 3;
  if (window.innerWidth >= 768) return 2;
  return 1;
}

type HeroShowcaseSliderProps = {
  items?: HeroItem[];
};

export default function HeroShowcaseSlider({ items }: HeroShowcaseSliderProps) {
  const heroItems = items && items.length > 0 ? items : defaultHeroItems;

  const [index, setIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(getVisibleCount);
  const [withTransition, setWithTransition] = useState(true);

  useEffect(() => {
    const updateVisibleCount = () => {
      setVisibleCount(getVisibleCount());
    };

    window.addEventListener("resize", updateVisibleCount);

    return () => window.removeEventListener("resize", updateVisibleCount);
  }, []);

  const extendedItems = useMemo(() => {
    return [...heroItems, ...heroItems.slice(0, visibleCount)];
  }, [heroItems, visibleCount]);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((prev) => prev + 1);
      setWithTransition(true);
    }, AUTO_DELAY);

    return () => clearInterval(interval);
  }, []);

  const handleTransitionEnd = () => {
    if (index >= heroItems.length) {
      setWithTransition(false);
      setIndex(0);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setWithTransition(true));
      });
    }
  };

  return (
    <section className="overflow-hidden">
      <div
        className={`flex ${withTransition ? "transition-transform duration-700" : ""}`}
        style={{ transform: `translateX(-${(index * 100) / visibleCount}%)` }}
        onTransitionEnd={handleTransitionEnd}
      >
        {extendedItems.map((item, idx) => (
          <article key={`${item.id}-${idx}`} className="relative h-[660px] w-full shrink-0 md:w-1/2 xl:w-1/3">
            <a href={item.linkUrl && item.linkUrl.trim() ? item.linkUrl : "/products"} className="block h-full w-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.image} alt={item.title} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-black/30" />
              <div className="absolute bottom-8 left-6 z-10 text-white">
                <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-slate-100">{item.subtitle}</p>
                <h2 className="mt-2 text-lg font-semibold uppercase tracking-[0.08em]">{item.title}</h2>
              </div>
            </a>
          </article>
        ))}
      </div>
    </section>
  );
}
