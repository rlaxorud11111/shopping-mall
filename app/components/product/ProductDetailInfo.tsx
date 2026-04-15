"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toKoreanCategoryLabel, type UiProductDetail } from "@/lib/products";
import { addCartItem } from "@/lib/cart";
import { DELIVERY_SCHEDULE_TEXT, SHIPPING_POLICY_TEXT } from "@/lib/sitePolicy";

type ProductDetailInfoProps = {
  product: UiProductDetail;
};

function getCategorySummary(category: string) {
  const summaries: Record<string, string> = {
    tops: "탄탄한 원단감과 깔끔한 실루엣이 돋보이는 데일리 상의",
    bottoms: "자연스러운 실루엣과 편안한 착용감이 돋보이는 데일리 팬츠",
    outerwear: "계절감에 맞춰 가볍게 걸치기 좋은 실용적인 아우터",
    shoes: "안정적인 착화감과 깔끔한 디자인의 베이식 슈즈",
    accessories: "스타일의 완성도를 높여주는 포인트 액세서리",
  };

  return summaries[category] ?? "단정한 무드와 편안한 착용감을 갖춘 데일리 아이템";
}

export default function ProductDetailInfo({ product }: ProductDetailInfoProps) {
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [selectedOption, setSelectedOption] = useState("");
  const [isLiked, setIsLiked] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isAddedToCart, setIsAddedToCart] = useState(false);
  const [showCartConfirm, setShowCartConfirm] = useState(false);
  const [optionError, setOptionError] = useState(false);
  const [cartError, setCartError] = useState("");

  const optionItems = useMemo(
    () => product.optionStocks.map((option) => ({ ...option, label: option.isSoldOut ? `${option.value} (품절)` : option.value })),
    [product.optionStocks],
  );

  const selectedOptionStock = useMemo(
    () => optionItems.find((option) => option.value === selectedOption) ?? null,
    [optionItems, selectedOption],
  );

  const allOptionsSoldOut = useMemo(() => optionItems.length > 0 && optionItems.every((option) => option.isSoldOut), [optionItems]);

  const totalPriceLabel = useMemo(() => {
    const total = product.price * quantity;
    return `₩${new Intl.NumberFormat("ko-KR").format(total)}`;
  }, [product.price, quantity]);

  const savingPointLabel = useMemo(() => {
    const points = Math.floor(product.price * 0.01);
    return `${new Intl.NumberFormat("ko-KR").format(points)}원`;
  }, [product.price]);

  const summaryDescription = product.description?.trim() ? product.description : getCategorySummary(product.category);

  const handleAddToCart = async () => {
    if (!selectedOption) {
      setOptionError(true);
      setCartError("옵션을 선택해주세요.");
      return false;
    }

    if (!selectedOptionStock || selectedOptionStock.isSoldOut || selectedOptionStock.stockQuantity <= 0) {
      setOptionError(true);
      setCartError("선택한 옵션은 품절입니다.");
      return false;
    }

    if (quantity > selectedOptionStock.stockQuantity) {
      setOptionError(true);
      setCartError(`선택한 옵션의 재고는 ${selectedOptionStock.stockQuantity}개입니다.`);
      return false;
    }

    try {
      await addCartItem({
        id: product.id,
        name: product.name,
        brand: product.brand,
        price: product.price,
        priceLabel: product.priceLabel,
        image: product.image,
        option: selectedOption,
        quantity,
      });

      setIsAddedToCart(true);
      setShowCartConfirm(true);
      setOptionError(false);
      setCartError("");
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : "장바구니 저장 중 오류가 발생했습니다.";
      setCartError(message);
      return false;
    }
  };

  const handleBuyNow = async () => {
    if (!selectedOption) {
      setOptionError(true);
      return;
    }

    const added = await handleAddToCart();
    if (added) {
      router.push("/cart");
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 1500);
    } catch {
      setIsCopied(false);
    }
  };

  return (

    <div className="space-y-10">
      <div className="space-y-5 border-b border-slate-200 pb-8">
        <div className="flex items-start justify-between">
          <div>


            <p className="text-xs font-normal uppercase tracking-[0.2em] text-slate-400">{product.brand}</p>
            <h1 className="mt-2 text-3xl font-semibold leading-tight tracking-tight text-slate-900">{product.name}</h1>
          </div>

          <div className="flex items-center gap-1.5 text-slate-500">
            <button type="button" onClick={handleShare} aria-label="공유" className="rounded-full p-2 transition-colors hover:bg-slate-100 hover:text-slate-900">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
                <path d="M8 12v7a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1h-7" />
                <path d="M5 15 15 5" />
                <path d="M9 5h6v6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setIsLiked((prev) => !prev)}
              aria-label="찜"
              className={`rounded-full p-2 transition-colors hover:bg-slate-100 ${isLiked ? "text-rose-500" : "text-slate-500 hover:text-slate-900"}`}
            >
              <svg viewBox="0 0 24 24" fill={isLiked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
                <path d="M12 21s-7-4.6-9.2-8.1C1 10.3 2.1 7 5.4 6.1 7.5 5.5 9.7 6.3 11 7.9c1.3-1.6 3.5-2.4 5.6-1.8 3.3.9 4.4 4.2 2.6 6.8C19 16.4 12 21 12 21Z" />
              </svg>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="rounded-full border border-slate-200 px-3 py-1">★ {product.rating.toFixed(1)}</span>
          <span className="rounded-full border border-slate-200 px-3 py-1">리뷰 {product.reviewCount.toLocaleString("ko-KR")}</span>
          <span className="rounded-full border border-slate-200 px-3 py-1">사이즈 {product.sizeRange}</span>
          <span className="rounded-full border border-slate-200 px-3 py-1">{toKoreanCategoryLabel(product.subcategory || product.category)}</span>
        </div>


        <p className="text-sm leading-6 text-slate-500">{summaryDescription}</p>

        {isCopied ? <p className="text-xs text-slate-500">상품 링크가 복사되었습니다.</p> : null}
        {isAddedToCart ? <p className="text-xs text-slate-500">장바구니에 상품이 담겼습니다.</p> : null}
        {cartError ? <p className="text-xs text-rose-500">{cartError}</p> : null}
      </div>

      <div className="space-y-4 border-b border-slate-200 pb-8">
        <div className="flex items-end justify-between">
          <p className="text-sm text-slate-500">판매가</p>

          <p className="text-3xl font-bold tracking-tight text-slate-900">{product.priceLabel}</p>
        </div>

        <div className="space-y-2 text-sm text-slate-600">
          <p className="flex items-center justify-between">
            <span>추가 적립금</span>
            <span className="font-medium text-slate-900">{savingPointLabel}</span>
          </p>
          <p className="flex items-center justify-between">
            <span>배송비</span>
            <span className="font-medium text-slate-900">{SHIPPING_POLICY_TEXT}</span>
          </p>
          <p className="flex items-center justify-between">
            <span>출고 일정</span>
            <span className="font-medium text-slate-900">{DELIVERY_SCHEDULE_TEXT}</span>
          </p>
          <p className="flex items-center justify-between">
            <span>무이자 할부</span>
            <span className="font-medium text-slate-900">카드사별 무이자 할부 적용</span>
          </p>
        </div>
      </div>


      <div className="space-y-7">
        <div className="space-y-2">
          <p className="text-sm font-medium text-slate-700">옵션 선택</p>
          <select
            value={selectedOption}
            onChange={(event) => {
              setSelectedOption(event.target.value);
              setOptionError(false);
              setCartError("");
              setQuantity(1);
            }}
            className="h-14 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none transition-colors focus:border-slate-900"
          >
            <option value="">옵션을 선택해주세요</option>
            {optionItems.map((option) => (
              <option key={option.value} value={option.value} disabled={option.isSoldOut}>
                {option.label}
              </option>
            ))}
          </select>

          {selectedOption ? (
            <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700">
              <span>{selectedOption}</span>
              <span className="text-slate-500">
                {selectedOptionStock ? (selectedOptionStock.isSoldOut ? "품절" : `재고 ${selectedOptionStock.stockQuantity}개`) : "선택됨"}
              </span>
            </div>
          ) : null}

          {optionError ? <p className="text-xs text-rose-500">사이즈(옵션)를 먼저 선택해주세요.</p> : null}
          {allOptionsSoldOut ? <p className="text-xs font-medium text-rose-600">현재 모든 옵션이 품절입니다.</p> : null}
        </div>

        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-slate-700">수량</p>

          <div className="flex items-center rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}

              className="h-12 w-12 text-base text-slate-700 transition-colors hover:bg-slate-50"
              aria-label="수량 감소"
            >
              -
            </button>

            <div className="flex h-12 min-w-12 items-center justify-center border-x border-slate-200 px-3 text-sm font-medium text-slate-900">{quantity}</div>
            <button
              type="button"
              onClick={() =>
                setQuantity((prev) => {
                  const max = selectedOptionStock?.stockQuantity && selectedOptionStock.stockQuantity > 0 ? selectedOptionStock.stockQuantity : 99;
                  return Math.min(max, prev + 1);
                })
              }
              className="h-12 w-12 text-base text-slate-700 transition-colors hover:bg-slate-50"
              aria-label="수량 증가"
            >
              +
            </button>
          </div>
        </div>

        {selectedOption ? (
          <div className="flex items-center justify-between border-t border-slate-200 pt-5">
            <p className="text-sm text-slate-500">총 상품 금액</p>
            <p className="text-2xl font-semibold text-slate-900">{totalPriceLabel}</p>
          </div>
        ) : null}

        <div className="grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={allOptionsSoldOut}
            className="h-14 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-900 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {allOptionsSoldOut ? "품절" : "장바구니 담기"}
          </button>

          <button
            type="button"
            onClick={handleBuyNow}
            disabled={allOptionsSoldOut}
            className="h-14 rounded-xl bg-slate-900 text-sm font-medium text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-50"
          >
            {allOptionsSoldOut ? "품절" : "바로 구매"}
          </button>

        </div>
      </div>

      {showCartConfirm ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm space-y-4 rounded-xl bg-white p-6 text-center shadow-lg">
            <p className="text-sm font-medium text-slate-900">장바구니에 상품이 담겼습니다.</p>
            <p className="text-sm text-slate-500">장바구니로 이동하시겠습니까?</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowCartConfirm(false);
                  setIsAddedToCart(false);
                }}
                className="h-11 rounded-xl border border-slate-300 text-sm text-slate-700"
              >
                쇼핑 계속하기
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCartConfirm(false);
                  setIsAddedToCart(false);
                  router.push("/cart");
                }}
                className="h-11 rounded-xl bg-slate-900 text-sm text-white"
              >
                장바구니 이동
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
