import { Suspense } from "react";
import OrderCompleteClient from "./OrderCompleteClient";

export default function OrderCompletePage() {
  return (
    <Suspense fallback={<section className="mx-auto max-w-xl p-8 text-sm text-slate-500">주문 정보를 확인하는 중입니다...</section>}>
      <OrderCompleteClient />
    </Suspense>
  );
}
