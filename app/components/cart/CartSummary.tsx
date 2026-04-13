type CartSummaryProps = {
  totalPrice: number;
  shippingFee: number;
  finalPrice: number;
  selectedCount: number;
  isOrdering: boolean;
  onOrder: () => Promise<void>;
};

const numberFormatter = new Intl.NumberFormat("ko-KR");

export default function CartSummary({ totalPrice, shippingFee, finalPrice, selectedCount, isOrdering, onOrder }: CartSummaryProps) {
  return (
    <div className="space-y-4 border border-slate-300 bg-white p-5 lg:sticky lg:top-24 lg:h-fit">
      <h2 className="text-[15px] font-semibold text-slate-900">결제 정보</h2>
      <p className="text-xs text-slate-500">선택 상품 {selectedCount}건</p>

      <div className="space-y-2 border-y border-slate-200 py-3 text-sm text-slate-600">
        <p className="flex items-center justify-between">
          <span>총 상품금액</span>
          <span className="text-slate-900">₩{numberFormatter.format(totalPrice)}</span>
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

      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-500">총 결제금액</span>
        <span className="text-[28px] font-semibold text-slate-900">₩{numberFormatter.format(finalPrice)}</span>
      </div>

      <div className="grid gap-2 pt-1">
        <button type="button" className="h-11 border border-slate-300 text-sm text-slate-700 transition hover:bg-slate-50">
          쇼핑 계속하기
        </button>
        <button
          type="button"
          onClick={onOrder}
          disabled={isOrdering || selectedCount === 0}
          className="h-11 bg-slate-900 text-sm font-medium text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isOrdering ? "주문 생성 중..." : "선택상품 구매하기"}
        </button>
      </div>
    </div>
  );
}
