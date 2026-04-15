import Link from "next/link";
import { redirect } from "next/navigation";
import { createOrderFromSelectedItemsServer, getCheckoutSummaryBySelectedKeys, parseSelectedItemKeys } from "@/lib/order-server";
import { FREE_SHIPPING_MIN, SHIPPING_FEE } from "@/lib/sitePolicy";

type OrderPageProps = {
  searchParams: Promise<{ selected?: string; error?: string }>;
};

const numberFormatter = new Intl.NumberFormat("ko-KR");

async function submitOrderAction(selectedRaw: string, formData: FormData) {
  "use server";

  const selectedKeys = parseSelectedItemKeys(selectedRaw);

  if (selectedKeys.length === 0) {
    redirect("/cart");
  }

  const recipientName = String(formData.get("recipientName") ?? "").trim();
  const recipientPhone = String(formData.get("recipientPhone") ?? "").trim();
  const shippingAddress = String(formData.get("shippingAddress") ?? "").trim();
  const paymentMethod = String(formData.get("paymentMethod") ?? "card").trim();

  try {
    const result = await createOrderFromSelectedItemsServer(selectedKeys, {
      recipientName,
      recipientPhone,
      shippingAddress,
      paymentMethod,
    });

    redirect(`/order/complete?orderId=${result.orderId}&orderNumber=${result.orderNumber}&status=pending`);
  } catch (error) {
    const message = error instanceof Error ? error.message : "주문 생성 중 오류가 발생했습니다.";
    redirect(`/order?selected=${encodeURIComponent(selectedRaw)}&error=${encodeURIComponent(message)}`);
  }
}

export default async function OrderPage({ searchParams }: OrderPageProps) {
  const resolved = await searchParams;
  const selectedRaw = resolved.selected ?? "";
  const selectedKeys = parseSelectedItemKeys(selectedRaw);

  if (selectedKeys.length === 0) {
    redirect("/cart");
  }

  const summary = await getCheckoutSummaryBySelectedKeys(selectedKeys);

  if (summary.items.length === 0) {
    redirect("/cart");
  }

  const shippingFee = summary.totalPrice >= FREE_SHIPPING_MIN || summary.totalPrice === 0 ? 0 : SHIPPING_FEE;
  const finalPrice = summary.totalPrice + shippingFee;
  const errorMessage = resolved.error ? decodeURIComponent(resolved.error) : "";

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white px-6 py-6">
        <p className="text-xs font-semibold tracking-[0.16em] text-slate-400">ORDER SHEET</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">주문서</h1>
        <p className="mt-1 text-sm text-slate-500">선택한 상품을 확인하고 주문 정보를 입력하세요.</p>
      </div>

      {errorMessage ? <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-600">{errorMessage}</p> : null}

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <article className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">주문 상품</h2>
              <p className="text-xs text-slate-500">총 {summary.items.length}개</p>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-500">
                    <th className="py-3 font-medium">상품명</th>
                    <th className="py-3 font-medium">옵션</th>
                    <th className="py-3 text-center font-medium">수량</th>
                    <th className="py-3 text-right font-medium">가격</th>
                    <th className="py-3 text-right font-medium">금액</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.items.map((item) => (
                    <tr key={`${item.productId}-${item.optionValue}`} className="border-b border-slate-100 text-slate-700">
                      <td className="py-3 text-slate-900">{item.productName}</td>
                      <td className="py-3">{item.optionValue}</td>
                      <td className="py-3 text-center">{item.quantity}</td>
                      <td className="py-3 text-right">₩{numberFormatter.format(item.unitPrice)}</td>
                      <td className="py-3 text-right font-semibold text-slate-900">₩{numberFormatter.format(item.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          <article className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">배송 / 결제 정보</h2>
            <form action={submitOrderAction.bind(null, selectedRaw)} className="mt-4 space-y-3">
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-1">
                  <label htmlFor="recipientName" className="text-xs text-slate-500">
                    수령인
                  </label>
                  <input
                    id="recipientName"
                    name="recipientName"
                    defaultValue="홍길동"
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 outline-none focus:border-slate-500"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="recipientPhone" className="text-xs text-slate-500">
                    연락처
                  </label>
                  <input
                    id="recipientPhone"
                    name="recipientPhone"
                    defaultValue="010-1234-5678"
                    className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 outline-none focus:border-slate-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="shippingAddress" className="text-xs text-slate-500">
                  배송지
                </label>
                <input
                  id="shippingAddress"
                  name="shippingAddress"
                  defaultValue="서울특별시 강남구 테헤란로 00길 00"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 outline-none focus:border-slate-500"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="paymentMethod" className="text-xs text-slate-500">
                  결제수단
                </label>
                <select
                  id="paymentMethod"
                  name="paymentMethod"
                  defaultValue="card"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 outline-none focus:border-slate-500"
                >
                  <option value="card">신용/체크카드</option>
                  <option value="bank_transfer">계좌이체</option>
                  <option value="kakao_pay">카카오페이</option>
                </select>
              </div>

              <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-3">
                <Link href="/cart" className="inline-flex h-10 items-center justify-center rounded-md border border-slate-300 px-4 text-sm text-slate-700 hover:bg-slate-100">
                  장바구니로
                </Link>
                <button type="submit" className="h-10 rounded-md bg-slate-900 px-4 text-sm font-medium text-white hover:bg-black">
                  주문 생성하기
                </button>
              </div>
            </form>
          </article>
        </div>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 lg:sticky lg:top-24">
          <h2 className="text-base font-semibold text-slate-900">결제 금액</h2>

          <div className="mt-4 space-y-2 rounded-lg border border-slate-200 bg-slate-50/80 p-3 text-sm text-slate-600">
            <p className="flex items-center justify-between">
              <span>총 상품금액</span>
              <span className="text-slate-900">₩{numberFormatter.format(summary.totalPrice)}</span>
            </p>
            <p className="flex items-center justify-between">
              <span>할인금액</span>
              <span className="text-slate-900">₩0</span>
            </p>
            <p className="flex items-center justify-between">
              <span>배송비</span>
              <span className="text-slate-900">₩{numberFormatter.format(shippingFee)}</span>
            </p>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3">
            <span className="text-sm text-slate-500">최종 결제예정금액</span>
            <span className="text-2xl font-semibold text-slate-900">₩{numberFormatter.format(finalPrice)}</span>
          </div>
        </aside>
      </div>
    </section>
  );
}
