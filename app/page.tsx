import FeaturedSlider from "@/app/components/home/FeaturedSlider";
import HeroShowcaseSlider from "@/app/components/home/HeroShowcaseSlider";
import ProductCard from "@/app/components/product/ProductCard";
import { getPublicHomeBanners } from "@/lib/home-banner";
import { getProducts, getWeeklyBestProducts, type UiProduct } from "@/lib/products";
import { COMPANY_INFO } from "@/lib/sitePolicy";

function HomeSectionTitle({ title, description }: { title: string; description: string }) {
  return (
    <div className="space-y-1 text-center">
      <h2 className="text-lg font-semibold tracking-[0.08em] text-slate-900">{title}</h2>
      <p className="text-xs text-slate-500">{description}</p>
    </div>
  );
}

export default async function HomePage() {
  const [weeklyBestProducts, newArrivalProducts, homeBanners] = await Promise.all([
    getWeeklyBestProducts(8),
    getProducts().catch((error) => {
      console.error("home getProducts error:", error);
      return [];
    }),
    getPublicHomeBanners(),
  ]);

  const bestItems: UiProduct[] = weeklyBestProducts.map((product, index) => ({
    ...product,
    badge: product.badge ?? (index < 8 ? "BEST" : undefined),
  }));

  return (
    <div className="space-y-20 pb-20">
      <HeroShowcaseSlider
        items={homeBanners.map((banner) => ({
          id: banner.id,
          title: banner.title,
          subtitle: banner.subtitle,
          image: banner.image,
          linkUrl: banner.linkUrl,
        }))}
      />

      <FeaturedSlider items={newArrivalProducts.slice(0, 8)} />

      <section className="space-y-5 py-12">
        <HomeSectionTitle title="BEST 상품" description="이번 주 실시간 인기 상품" />
        {bestItems.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-16 md:grid-cols-3 xl:grid-cols-4">
            {bestItems.map((item) => (
              <ProductCard key={item.id} {...item} />
            ))}
          </div>
        ) : (
          <p className="text-center text-sm text-slate-500">이번 주 추천 상품을 준비 중입니다.</p>
        )}
      </section>

      <section className="py-16">
        <div className="rounded-xl bg-slate-950 px-8 py-14 text-white">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-300">Special Event</p>
            <h2 className="mt-3 text-2xl font-semibold uppercase tracking-[0.18em]">Members Only Season-Off 10%</h2>
            <p className="mt-3 text-sm text-slate-300">Enjoy a welcome coupon and limited weekend benefits prepared for the new season.</p>
          </div>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button type="button" className="h-12 rounded-xl bg-white px-6 text-sm font-medium text-slate-900">
              View Promotion
            </button>
            <button type="button" className="h-12 rounded-xl border border-white/60 px-6 text-sm font-medium text-white">
              Get Coupon
            </button>
          </div>
        </div>
      </section>

      <footer className="rounded-xl border border-slate-200 bg-white px-8 py-10">
        <h3 className="text-lg font-bold text-slate-900">{COMPANY_INFO.name}</h3>
        <p className="mt-3 text-sm text-slate-700">대표: {COMPANY_INFO.ceo} | 사업자등록번호: {COMPANY_INFO.businessNumber}</p>
        <p className="mt-1 text-sm text-slate-700">고객센터: {COMPANY_INFO.csPhone} ({COMPANY_INFO.csHours})</p>
        <p className="mt-1 text-sm text-slate-500">{COMPANY_INFO.address}</p>
      </footer>
    </div>
  );
}
