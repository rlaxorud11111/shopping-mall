"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getProducts, type UiProduct } from "@/lib/products";

export default function ProductSlider() {
  const [items, setItems] = useState<UiProduct[]>([]);

  useEffect(() => {
    const load = async () => {
      const products = await getProducts({ sort: "popular" });
      setItems(products.slice(0, 8));
    };

    load();
  }, []);

  if (items.length === 0) {
    return null;
  }

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold text-slate-900">같이 보면 좋은 상품</h2>
      <div className="flex gap-4 overflow-x-auto pb-2">
        {items.map((item) => (
          <Link key={item.id} href={`/products/${item.id}`} className="w-[180px] shrink-0">
            <div className="aspect-[3/4] overflow-hidden bg-slate-100">
              {item.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-[11px] text-slate-400">NO IMAGE</div>
              )}
            </div>
            <div className="mt-2">
              <p className="truncate text-sm text-slate-900">{item.name}</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">{item.priceLabel}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
