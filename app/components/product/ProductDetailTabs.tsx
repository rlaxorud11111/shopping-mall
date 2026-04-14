import type { UiProductDetail } from "@/lib/products";
import { DELIVERY_SCHEDULE_TEXT, RETURN_POLICY_TEXT, SHIPPING_POLICY_TEXT } from "@/lib/sitePolicy";

type ProductDetailTabsProps = {
  product: UiProductDetail;
};

function getDescriptionByCategory(category: string, fallbackDescription: string) {
  const mapped: Record<string, string> = {
    tops: "탄탄한 원단감과 안정적인 핏을 바탕으로 제작된 상의입니다. 단정한 무드와 편안한 착용감을 함께 갖춰 데일리룩부터 주말 스타일링까지 폭넓게 활용할 수 있습니다.",
    bottoms: "자연스러운 실루엣과 편안한 착용감을 중심으로 제작된 하의입니다. 다양한 상의와 매치가 쉬워 일상적인 데일리 코디에 활용하기 좋습니다.",
    outerwear: "계절감에 맞춰 가볍게 걸치기 좋은 아우터입니다. 단독 포인트는 물론 레이어드 스타일링의 완성도를 높여주는 실용적인 아이템입니다.",
    shoes: "데일리 착용에 적합한 편안한 착화감과 안정적인 밸런스를 갖춘 슈즈입니다. 깔끔한 디자인으로 다양한 스타일에 자연스럽게 어울립니다.",
    accessories: "스타일의 완성도를 높여주는 포인트 액세서리입니다. 부담 없이 매치하기 좋고 활용도가 높은 실용적인 아이템으로 구성했습니다.",
  };

  return mapped[category] ?? fallbackDescription;
}

export default function ProductDetailTabs({ product }: ProductDetailTabsProps) {
  const detailedDescription = getDescriptionByCategory(product.category, product.description);

  return (
    <section className="space-y-10 py-2">
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 text-sm font-semibold text-slate-600">
        <span className="rounded-full bg-slate-900 px-3 py-1 text-white">상품 설명</span>
        <span className="rounded-full bg-slate-100 px-3 py-1">소재 및 사이즈</span>
        <span className="rounded-full bg-slate-100 px-3 py-1">배송 안내</span>
        <span className="rounded-full bg-slate-100 px-3 py-1">교환 / 반품 안내</span>
      </div>

      <article className="space-y-3">
        <h2 className="text-xl font-bold text-slate-900">상품 설명</h2>
        <p className="leading-7 text-slate-700">{detailedDescription}</p>
        <p className="leading-7 text-slate-700">
          편안한 착용감과 자연스러운 실루엣을 중심으로 제작된 상품입니다. 단독 착용은 물론 다양한 아우터와도 쉽게
          매치되며, 일상적인 데일리 스타일링에 활용하기 좋습니다.
        </p>
      </article>

      <article className="grid gap-3 border-y border-slate-200 py-6 text-sm text-slate-700 md:grid-cols-2">
        <p>
          <span className="font-semibold text-slate-900">소재</span>
          <br />
          코튼 혼방
        </p>
        <p>
          <span className="font-semibold text-slate-900">핏</span>
          <br />
          레귤러핏 / 루즈핏 (상품별 상이)
        </p>
        <p>
          <span className="font-semibold text-slate-900">두께감 / 비침 / 신축성</span>
          <br />
          보통 / 없음 / 약간
        </p>
        <p>
          <span className="font-semibold text-slate-900">사이즈 범위</span>
          <br />
          M-XL (상품별 실측 참고)
        </p>
      </article>

      <article className="grid gap-6 border-b border-slate-200 pb-6 text-sm text-slate-700 md:grid-cols-2">
        <div>
          <h3 className="font-bold text-slate-900">배송 안내</h3>
          <ul className="mt-2 list-disc space-y-1 pl-4">
            <li>{SHIPPING_POLICY_TEXT}</li>
            <li>{DELIVERY_SCHEDULE_TEXT}</li>
            <li>도서산간 지역은 추가 배송비가 발생할 수 있습니다.</li>
          </ul>
        </div>
        <div>
          <h3 className="font-bold text-slate-900">교환 / 반품 안내</h3>
          <ul className="mt-2 list-disc space-y-1 pl-4">
            <li>{RETURN_POLICY_TEXT}</li>
            <li>단순 변심에 의한 교환/반품 배송비는 고객 부담입니다.</li>
            <li>상품 훼손, 착용 흔적, 택 제거 시 교환/반품이 제한될 수 있습니다.</li>
            <li>자세한 문의는 고객센터를 통해 접수 부탁드립니다.</li>
          </ul>
        </div>
      </article>

      <article className="border-t border-slate-200 pt-6 text-xs leading-6 text-slate-500">
        ※ 모니터 해상도와 촬영 환경에 따라 실제 색상은 화면과 다소 차이가 있을 수 있습니다.
      </article>
    </section>
  );
}
