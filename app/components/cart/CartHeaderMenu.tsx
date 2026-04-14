"use client";

export default function CartHeaderMenu() {
  return (
    <div className="border-b border-slate-200 pb-3 text-xs text-slate-500">
      <p className="font-medium text-slate-700">장바구니 &gt; 주문/결제 &gt; 주문완료</p>
      <p className="mt-1 text-[11px] text-slate-400">현재 단계: 장바구니</p>
    </div>
  );
}