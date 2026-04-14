"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import CartHeaderMenu from "@/app/components/cart/CartHeaderMenu";
import CartTable from "@/app/components/cart/CartTable";
import CartSummary from "@/app/components/cart/CartSummary";
import ProductSlider from "@/app/components/product/ProductSlider";
import InstagramSection from "@/app/components/common/InstagramSection";
import { calculateCartTotal, getCartItems, migrateLocalCartToSupabase, removeCartItem, type CartItem, updateCartItemQuantity } from "@/lib/cart";
import { createOrderFromCart } from "@/lib/order";
import { FREE_SHIPPING_MIN, SHIPPING_FEE } from "@/lib/sitePolicy";

const numberFormatter = new Intl.NumberFormat("ko-KR");

export default function CartPage() {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [error, setError] = useState("");
  const [orderMessage, setOrderMessage] = useState("");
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
        setSelectedItemKeys(nextItems.map((item) => `${item.id}::${item.option}`));
      } catch (cartError) {
        const message = cartError instanceof Error ? cartError.message : "장바구니를 불러오지 못했습니다.";
        setError(message);
      }
    };

    initialize();
  }, []);

  const selectedItems = useMemo(
    () => items.filter((item) => selectedItemKeys.includes(`${item.id}::${item.option}`)),
    [items, selectedItemKeys],
  );

  const totalPrice = useMemo(() => calculateCartTotal(selectedItems), [selectedItems]);
  const shippingFee = totalPrice >= FREE_SHIPPING_MIN || totalPrice === 0 ? 0 : SHIPPING_FEE;
  const finalPrice = totalPrice + shippingFee;
  const isAllSelected = items.length > 0 && selectedItemKeys.length === items.length;

  const handleDecrease = async (item: CartItem) => {
    const nextItems = await updateCartItemQuantity(item.id, item.option, Math.max(1, item.quantity - 1));
    setItems(nextItems);
  };

  const handleIncrease = async (item: CartItem) => {
    const nextItems = await updateCartItemQuantity(item.id, item.option, item.quantity + 1);
    setItems(nextItems);
  };

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedItemKeys([]);
      return;
    }

    setSelectedItemKeys(items.map((item) => `${item.id}::${item.option}`));
  };

  const handleToggleSelectItem = (item: CartItem) => {
    const key = `${item.id}::${item.option}`;
    setSelectedItemKeys((prev) => (prev.includes(key) ? prev.filter((itemKey) => itemKey !== key) : [...prev, key]));
  };

  const handleRemove = async (item: CartItem) => {
    const nextItems = await removeCartItem(item.id, item.option);
    setItems(nextItems);
    setSelectedItemKeys((prev) => prev.filter((itemKey) => itemKey !== `${item.id}::${item.option}`));
  };

  const handleCreateOrder = async () => {
    setError("");
    setOrderMessage("");
    setIsOrdering(true);

    try {
      if (selectedItemKeys.length === 0) {
        throw new Error("선택한 상품이 없습니다.");
      }

      const result = await createOrderFromCart(
        {
          recipientName,
          recipientPhone,
          shippingAddress,
          paymentMethod,
        },
        selectedItemKeys,
      );
      setOrderMessage(`주문이 생성되었습니다. 결제 단계로 이동합니다. 주문번호: ${result.orderNumber}`);
      router.push(`/order/complete?orderId=${result.orderId}&orderNumber=${result.orderNumber}&status=pending`);
      const nextItems = await getCartItems();
      setItems(nextItems);
      setSelectedItemKeys(nextItems.map((item) => `${item.id}::${item.option}`));
    } catch (orderError) {
      const message = orderError instanceof Error ? orderError.message : "주문 생성 중 오류가 발생했습니다.";
      setError(message);
    } finally {
      setIsOrdering(false);
    }
  };

  return (
    <section className="space-y-10 pb-28 md:pb-12">
      <div className="space-y-3">
        <h1 className="text-3xl font-semibold text-slate-900">장바구니</h1>
        <p className="text-sm text-slate-500">상품 확인 후 배송/결제 정보를 입력하면 주문이 생성됩니다.</p>
        <CartHeaderMenu />
      </div>

      {error ? <p className="text-sm text-rose-500">{error}</p> : null}
      {orderMessage ? <p className="text-sm text-emerald-600">{orderMessage}</p> : null}

      <div className="space-y-5">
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

        <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
          <div className="rounded-xl border border-slate-200 p-4 md:p-5">
            <h2 className="text-base font-semibold text-slate-900">배송 / 결제 정보</h2>
            <p className="mt-1 text-xs text-slate-500">실제 결제 연동 전 단계이며, 입력한 정보로 주문내역을 확인할 수 있습니다.</p>
            <div className="mt-4 grid gap-3 text-sm md:grid-cols-2">
              <div className="space-y-1 md:col-span-1">
                <label className="text-slate-500">수령인</label>
                <input
                  value={recipientName}
                  onChange={(event) => setRecipientName(event.target.value)}
                  className="w-full border border-slate-300 px-3 py-2 text-slate-700 outline-none focus:border-slate-500"
                />
              </div>
              <div className="space-y-1 md:col-span-1">
                <label className="text-slate-500">연락처</label>
                <input
                  value={recipientPhone}
                  onChange={(event) => setRecipientPhone(event.target.value)}
                  className="w-full border border-slate-300 px-3 py-2 text-slate-700 outline-none focus:border-slate-500"
                />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="text-slate-500">배송지</label>
                <input
                  value={shippingAddress}
                  onChange={(event) => setShippingAddress(event.target.value)}
                  className="w-full border border-slate-300 px-3 py-2 text-slate-700 outline-none focus:border-slate-500"
                />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="text-slate-500">결제수단</label>
                <select
                  value={paymentMethod}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                  className="w-full border border-slate-300 px-3 py-2 text-slate-700 outline-none focus:border-slate-500"
                >
                  <option value="card">신용/체크카드</option>
                  <option value="bank_transfer">계좌이체</option>
                  <option value="kakao_pay">카카오페이</option>
                </select>
              </div>
            </div>
          </div>

          <CartSummary
            totalPrice={totalPrice}
            shippingFee={shippingFee}
            finalPrice={finalPrice}
            selectedCount={selectedItemKeys.length}
            isOrdering={isOrdering}
            onOrder={handleCreateOrder}
          />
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
              className="h-11 w-40 bg-slate-900 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isOrdering ? "처리 중..." : "구매하기"}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
