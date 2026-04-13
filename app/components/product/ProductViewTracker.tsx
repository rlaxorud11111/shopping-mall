"use client";

import { useEffect } from "react";
import { incrementProductViewCount } from "@/lib/products";

type ProductViewTrackerProps = {
  productId: string;
};

const VIEWED_PRODUCT_KEY = "shoping_viewed_products";

export default function ProductViewTracker({ productId }: ProductViewTrackerProps) {
  useEffect(() => {
    const viewedRaw = window.sessionStorage.getItem(VIEWED_PRODUCT_KEY);
    const viewedIds = viewedRaw ? (JSON.parse(viewedRaw) as string[]) : [];

    if (viewedIds.includes(productId)) {
      return;
    }

    incrementProductViewCount(productId);

    const nextViewedIds = [...viewedIds, productId];
    window.sessionStorage.setItem(VIEWED_PRODUCT_KEY, JSON.stringify(nextViewedIds));
  }, [productId]);

  return null;
}
