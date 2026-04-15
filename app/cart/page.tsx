"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import CartHeaderMenu from "@/app/components/cart/CartHeaderMenu";
import CartTable from "@/app/components/cart/CartTable";
import CartSummary from "@/app/components/cart/CartSummary";
import ProductSlider from "@/app/components/product/ProductSlider";
import InstagramSection from "@/app/components/common/InstagramSection";
import { calculateCartTotal, getCartItems, migrateLocalCartToSupabase, removeCartItem, type CartItem, updateCartItemQuantity } from "@/lib/cart";
import { FREE_SHIPPING_MIN, SHIPPING_FEE } from "@/lib/sitePolicy";

const numberFormatter = new Intl.NumberFormat("ko-KR");

export default function CartPage() {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [error, setError] = useState("");
  const [isOrdering, setIsOrdering] = useState(false);
  const [selectedItemKeys, setSelectedItemKeys] = useState<string[]>([]);
  const [recipientName, setRecipientName] = useState("홍길동");
  const [recipientPhone, setRecipientPhone] = useState("010-1234-5678");
  const [shippingAddress, setShippingAddress] = useState("서울특별시 강남구 테헤란로 00길 00");
  const [paymentMethod, setPaymentMethod] = useState("card");

  useEffect(() => {
    const initialize = async () => {
      try {
        await migrateLocalCartToSupabase();
        const nextItems = await getCartItems();
        setItems(nextItems);
        setSelectedItemKeys(nextItems.filter((item) => !item.isSoldOut).map((item) => `${item.id}::${item.option}`));
      } catch (cartError) {
        const message = cartError instanceof Error ? cartError.message : "장바구니를 불러오지 못했습니다.";
        setError(message);
      }
    };

    initialize();
  }, []);

  const selectedItems = useMemo(
    () => items.filter((item) => selectedItemKeys.includes(`${item.id}::${item.option}`) && !item.isSoldOut),
    [items, selectedItemKeys],
  );

  const totalPrice = useMemo(() => calculateCartTotal(selectedItems), [selectedItems]);
  const discountPrice = 0;
  const shippingFee = totalPrice >= FREE_SHIPPING_MIN || totalPrice === 0 ? 0 : SHIPPING_FEE;
  const finalPrice = Math.max(0, totalPrice - discountPrice + shippingFee);
  const selectableItems = useMemo(() => items.filter((item) => !item.isSoldOut), [items]);
  const isAllSelected = selectableItems.length > 0 && selectedItemKeys.length === selectableItems.length;

  const handleDecrease = async (item: CartItem) => {
    const nextItems = await updateCartItemQuantity(item.id, item.option, Math.max(1, item.quantity - 1));
    setItems(nextItems);
  };

  const handleIncrease = async (item: CartItem) => {
    if (item.isSoldOut) return;

    if (typeof item.availableQuantity === "number" && item.availableQuantity > 0 && item.quantity >= item.availableQuantity) {
      setError(`해당 옵션의 최대 재고는 ${item.availableQuantity}개입니다.`);
      return;
    }

    const nextItems = await updateCartItemQuantity(item.id, item.option, item.quantity + 1);
    setItems(nextItems);
  };

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedItemKeys([]);
      return;
    }

    setSelectedItemKeys(selectableItems.map((item) => `${item.id}::${item.option}`));
  };

  const handleToggleSelectItem = (item: CartItem) => {
    if (item.isSoldOut) return;

    const key = `${item.id}::${item.option}`;
    setSelectedItemKeys((prev) => (prev.includes(key) ? prev.filter((itemKey) => itemKey !== key) : [...prev, key]));
  };

  const handleRemove = async (item: CartItem) => {
    const nextItems = await removeCartItem(item.id, item.option);
    setItems(nextItems);
    setSelectedItemKeys((prev) => prev.filter((itemKey) => itemKey !== `${item.id}::${item.option}`));
  };

  const handleRemoveSelected = async () => {
    setError("");

    if (selectedItemKeys.length === 0) {
      setError("삭제할 상품을 선택해주세요.");
      return;
    }

    try {
      let nextItems = items;

      for (const item of items) {
        const key = `${item.id}::${item.option}`;
        if (!selectedItemKeys.includes(key)) continue;
        nextItems = await removeCartItem(item.id, item.option);
      }

      setItems(nextItems);
      setSelectedItemKeys([]);
    } catch (removeError) {
      const message = removeError instanceof Error ? removeError.message : "선택 상품 삭제 중 오류가 발생했습니다.";
      setError(message);
    }
  };

  useEffect(() => {
    const validKeys = new Set(items.filter((item) => !item.isSoldOut).map((item) => `${item.id}::${item.option}`));
    setSelectedItemKeys((prev) => prev.filter((key) => validKeys.has(key)));
  }, [items]);

  const handleCreateOrder = async () => {
    setError("");

    if (selectedItemKeys.length === 0) {
      setError("선택한 상품이 없습니다.");
      return;
    }

    const hasSoldOut = items.some((item) => selectedItemKeys.includes(`${item.id}::${item.option}`) && item.isSoldOut);
    if (hasSoldOut) {
      setError("품절 상품은 주문할 수 없습니다. 선택 해제 후 다시 시도해주세요.");
      return;
    }

    setIsOrdering(true);

    try {
      const encodedSelectedKeys = encodeURIComponent(JSON.stringify(selectedItemKeys));
      router.push(`/order?selected=${encodedSelectedKeys}`);
    } finally {
      setIsOrdering(false);
    }
  };

  return (
    <section className="space-y-8 pb-28 md:space-y-10 md:pb-12">
      <div className="rounded-2xl border border-slate-200 bg-white px-5 py-6 md:px-7 md:py-7">
        <p className="text-xs font-semibold tracking-[0.16em] text-slate-400">CART</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-900">장바구니</h1>
        <p className="mt-2 text-sm text-slate-500">상품 정보를 확인하고 주문 정보를 입력한 뒤 결제를 진행하세요.</p>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="rounded-full bg-slate-950 px-3 py-1 text-white">01 장바구니</span>
          <span>→</span>
          <span className="rounded-full bg-slate-100 px-3 py-1">02 주문/결제</span>
          <span>→</span>
          <span className="rounded-full bg-slate-100 px-3 py-1">03 완료</span>
        </div>

        <div className="mt-4">
          <CartHeaderMenu />
        </div>
      </div>

      {error ? <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-600">{error}</p> : null}

      <div className="space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 md:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">장바구니 상품</h2>
            <div className="flex items-center gap-2">
              <p className="text-xs text-slate-500">총 {items.length}개 상품 / 선택 {selectedItemKeys.length}개 (품절 {items.filter((item) => item.isSoldOut).length}개)</p>
              <button
                type="button"
                onClick={handleRemoveSelected}
                disabled={selectedItemKeys.length === 0}
                className="h-10 rounded-xl border border-slate-200 px-3 text-xs text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                선택 삭제
              </button>
            </div>
          </div>

          <CartTable
            items={items}
            selectedKeys={new Set(selectedItemKeys)}
            isAllSelected={isAllSelected}
            onToggleSelectAll={handleToggleSelectAll}
            onToggleSelectItem={handleToggleSelectItem}
            onDecrease={handleDecrease}
            onIncrease={handleIncrease}
            onRemove={handleRemove}
          />
        </div>

        <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 md:p-5">
            <h2 className="text-base font-semibold text-slate-900">배송 / 결제 정보</h2>
            <p className="mt-1 text-xs text-slate-500">입력한 정보로 주문내역이 생성됩니다.</p>

            <div className="mt-4 grid gap-3 text-sm md:grid-cols-2">
              <div className="space-y-1 md:col-span-1">
                <label className="text-slate-500">수령인</label>
                <input
                  value={recipientName}
                  onChange={(event) => setRecipientName(event.target.value)}
                  className="h-12 w-full rounded-xl border border-slate-200 px-3 text-slate-700 outline-none focus:border-slate-900"
                />
              </div>
              <div className="space-y-1 md:col-span-1">
                <label className="text-slate-500">연락처</label>
                <input
                  value={recipientPhone}
                  onChange={(event) => setRecipientPhone(event.target.value)}
                  className="h-12 w-full rounded-xl border border-slate-200 px-3 text-slate-700 outline-none focus:border-slate-900"
                />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="text-slate-500">배송지</label>
                <input
                  value={shippingAddress}
                  onChange={(event) => setShippingAddress(event.target.value)}
                  className="h-12 w-full rounded-xl border border-slate-200 px-3 text-slate-700 outline-none focus:border-slate-900"
                />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="text-slate-500">결제수단</label>
                <select
                  value={paymentMethod}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                  className="h-12 w-full rounded-xl border border-slate-200 px-3 text-slate-700 outline-none focus:border-slate-900"
                >
                  <option value="card">신용/체크카드</option>
                  <option value="bank_transfer">계좌이체</option>
                  <option value="kakao_pay">카카오페이</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <CartSummary
              totalPrice={totalPrice}
              shippingFee={shippingFee}
              finalPrice={finalPrice}
              selectedCount={selectedItemKeys.length}
              isOrdering={isOrdering}
              onOrder={handleCreateOrder}
            />

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="space-y-2">
                <Link
                  href="/products"
                  className="flex h-12 w-full items-center justify-center rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  쇼핑 계속하기
                </Link>
                <button
                  type="button"
                  onClick={handleCreateOrder}
                  disabled={isOrdering || selectedItemKeys.length === 0}
                  className="h-12 w-full rounded-xl bg-slate-950 text-sm font-medium text-white hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isOrdering ? "처리 중..." : `선택상품 구매하기 (${selectedItemKeys.length})`}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-8 pt-2">
        <ProductSlider />
        <InstagramSection />
      </div>

      {items.length > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-[60] border-t border-slate-200 bg-white p-3 md:hidden">
          <div className="mx-auto flex max-w-6xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] text-slate-500">결제 예상금액 (선택 {selectedItemKeys.length})</p>
              <p className="truncate text-lg font-semibold text-slate-900">₩{numberFormatter.format(finalPrice)}</p>
            </div>
            <button
              type="button"
              onClick={handleCreateOrder}
              disabled={isOrdering || selectedItemKeys.length === 0}
              className="h-12 w-40 rounded-xl bg-slate-950 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isOrdering ? "처리 중..." : "구매하기"}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
