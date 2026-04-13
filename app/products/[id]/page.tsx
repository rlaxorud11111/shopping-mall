import Link from "next/link";
import { getProductById } from "@/lib/products";
import ProductImageGallery from "@/app/components/product/ProductImageGallery";
import ProductDetailInfo from "@/app/components/product/ProductDetailInfo";
import ProductDetailTabs from "@/app/components/product/ProductDetailTabs";
import ProductViewTracker from "@/app/components/product/ProductViewTracker";

type ProductDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ProductDetailPage({ params }: ProductDetailPageProps) {
  const { id } = await params;
  const product = await getProductById(id);

  if (!product) {
    return (
      <section className="space-y-6">
        <Link href="/products" className="inline-flex text-sm font-semibold text-slate-700">
          ← 상품 목록으로
        </Link>
        <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">상품을 찾을 수 없습니다.</h1>
          <p className="mt-3 text-sm text-slate-500">요청하신 상품이 존재하지 않거나 삭제되었습니다.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-10 pb-6">
      <Link href="/products" className="inline-flex text-sm font-semibold text-slate-700">
        ← 상품 목록으로
      </Link>

      <div className="grid gap-10 border-b border-slate-200 pb-10 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <ProductImageGallery images={product.images} mainImage={product.mainImage} productName={product.name} />
        </div>

        <div className="lg:pl-2">
          <ProductDetailInfo product={product} />
        </div>
      </div>

      <ProductViewTracker productId={product.id} />
      <ProductDetailTabs product={product} />
    </section>
  );
}
