import Link from "next/link";
import { SHIPPING_POLICY_TEXT } from "@/lib/sitePolicy";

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
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:sticky lg:top-24 lg:h-fit">
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-slate-900">결제 요약</h2>
        <p className="text-xs text-slate-500">선택 상품 {selectedCount}건</p>
        <p className="text-[11px] text-slate-500">{SHIPPING_POLICY_TEXT}</p>
      </div>

      <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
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

      <div className="flex items-center justify-between border-t border-slate-200 pt-3">
        <span className="text-sm text-slate-500">최종 결제예정금액</span>
        <span className="text-[30px] font-semibold tracking-[-0.01em] text-slate-900">₩{numberFormatter.format(finalPrice)}</span>
      </div>

      <div className="grid gap-2 pt-1">
        <Link href="/products" className="flex h-12 items-center justify-center rounded-xl border border-slate-200 text-sm text-slate-700 transition hover:bg-slate-50">
          쇼핑 계속하기
        </Link>
        <button
          type="button"
          onClick={onOrder}
          disabled={isOrdering || selectedCount === 0}
          className="h-12 rounded-xl bg-slate-950 text-sm font-medium text-white transition hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isOrdering ? "주문 생성 중..." : "선택상품 주문하기"}
        </button>
      </div>
      <p className="text-[11px] leading-5 text-slate-400">결제 연동 전 시연 단계로, 주문 생성 후 주문내역 페이지에서 상태 확인이 가능합니다.</p>
    </div>
  );
}
