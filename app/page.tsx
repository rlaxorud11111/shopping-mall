import Link from "next/link";
import FeaturedSlider from "@/app/components/home/FeaturedSlider";
import HeroShowcaseSlider from "@/app/components/home/HeroShowcaseSlider";
import { getProducts, getWeeklyBestProducts, toKoreanCategoryLabel, type UiProduct } from "@/lib/products";

function HomeProductCard({ id, name, priceLabel, reviewCount, subcategory, keyword, image, badge }: UiProduct) {
  return (
    <article className="group">
      <Link href={`/products/${id}`} className="block">
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-100 via-slate-50 to-slate-200">
          {badge ? (
            <span className="absolute left-2 top-2 z-10 rounded bg-black px-2 py-1 text-[10px] font-bold tracking-wide text-white">
              {badge}
            </span>
          ) : null}

          <div className="aspect-[3/4] overflow-hidden transition duration-300 group-hover:scale-[1.02]">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt={name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-center">
                <p className="text-[11px] font-semibold tracking-[0.16em] text-slate-500">OKKANE EDIT</p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-3">
          <h3 className="text-sm font-semibold leading-5 text-slate-900">{name}</h3>
          <p className="mt-1 text-lg font-bold text-slate-900">{priceLabel}</p>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>리뷰 {reviewCount}</span>
            <span>{toKoreanCategoryLabel(subcategory || keyword)}</span>
          </div>
        </div>
      </Link>
    </article>
  );
}

function HomeSectionTitle({ title, description }: { title: string; description: string }) {
  return (
    <div className="text-center">
      <h2 className="text-2xl font-semibold uppercase tracking-[0.18em] text-slate-900">{title}</h2>
      <p className="mt-3 text-sm text-slate-500">{description}</p>
    </div>
  );
}

export default async function HomePage() {
  const [weeklyBestProducts, newArrivalProducts] = await Promise.all([getWeeklyBestProducts(8), getProducts()]);

  const bestItems: UiProduct[] = weeklyBestProducts.map((product, index) => ({
    ...product,
    badge: product.badge ?? (index < 8 ? "BEST" : undefined),
  }));

  return (
    <div className="space-y-20 pb-20">
      <HeroShowcaseSlider />

      <FeaturedSlider items={newArrivalProducts.slice(0, 8)} />

      <section className="space-y-7 py-16">
        <HomeSectionTitle title="WEEKLY BEST" description="이번 주 실시간 베스트 아이템" />
        <div className="grid gap-x-5 gap-y-10 md:grid-cols-4">
          {bestItems.map((item) => (
            <HomeProductCard key={item.id} {...item} />
          ))}
        </div>
      </section>

      <section className="py-16">
        <div className="rounded-xl bg-slate-900 px-8 py-14 text-white shadow-sm">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-300">Special Event</p>
            <h2 className="mt-3 text-2xl font-semibold uppercase tracking-[0.18em]">Members Only Season-Off 10%</h2>
            <p className="mt-3 text-sm text-slate-300">
              Enjoy a welcome coupon and limited weekend benefits prepared for the new season.
            </p>
          </div>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button type="button" className="rounded-lg bg-white px-6 py-3 text-sm font-semibold text-slate-900">
              View Promotion
            </button>
            <button type="button" className="rounded-lg border border-white/60 px-6 py-3 text-sm font-semibold text-white">
              Get Coupon
            </button>
          </div>
        </div>
      </section>

      <footer className="rounded-xl bg-white px-8 py-10 shadow-sm">
        <h3 className="text-lg font-bold text-slate-900">OKKANE STYLE SHOP</h3>
        <p className="mt-3 text-sm text-slate-700">대표: 홍길동 | 사업자등록번호: 123-45-67890</p>
        <p className="mt-1 text-sm text-slate-700">고객센터: 1588-0000 (평일 10:00 - 17:00)</p>
        <p className="mt-1 text-sm text-slate-500">서울특별시 강남구 테헤란로 00길 00</p>
      </footer>
    </div>
  );
}
