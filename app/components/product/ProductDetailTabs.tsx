"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import ProductReviewWriteButton from "@/app/components/product/ProductReviewWriteButton";
import type { ProductReview, UiProductDetail } from "@/lib/products";
import { DELIVERY_SCHEDULE_TEXT, RETURN_POLICY_TEXT, SHIPPING_POLICY_TEXT } from "@/lib/sitePolicy";

type ProductDetailTabsProps = {
  product: UiProductDetail;
  reviews: ProductReview[];
};

type ReviewPreview = {
  imageUrls: string[];
  content: string;
  reviewerName: string;
  purchaseSize: string;
  createdAt: string;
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

function buildRatingDistribution(reviews: ProductReview[], fallbackReviewCount: number, fallbackRating: number) {
  if (reviews.length === 0) {
    if (fallbackReviewCount <= 0) {
      return [5, 4, 3, 2, 1].map((score) => ({ score, count: 0, ratio: 0 }));
    }

    const rounded = Math.round(fallbackRating);
    return [5, 4, 3, 2, 1].map((score) => {
      const count = score === rounded ? fallbackReviewCount : 0;
      const ratio = fallbackReviewCount > 0 ? (count / fallbackReviewCount) * 100 : 0;
      return { score, count, ratio };
    });
  }

  const reviewCount = reviews.length;

  return [5, 4, 3, 2, 1].map((score) => {
    const count = reviews.filter((review) => Math.round(review.rating) === score).length;
    const ratio = reviewCount > 0 ? (count / reviewCount) * 100 : 0;
    return { score, count, ratio };
  });
}

export default function ProductDetailTabs({ product, reviews }: ProductDetailTabsProps) {
  const detailedDescription = getDescriptionByCategory(product.category, product.description);
  const detailDescriptionImages = product.detailImages ?? [];
  const reviewCount = reviews.length > 0 ? reviews.length : product.reviewCount ?? 0;
  const reviewRating =
    reviews.length > 0 ? Number((reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)) : Number(product.rating.toFixed(1));
  const ratingDistribution = buildRatingDistribution(reviews, product.reviewCount ?? 0, product.rating);
  const photoReviews = reviews.filter((review) => review.imageUrls.length > 0).slice(0, 8);
  const [selectedReviewPreview, setSelectedReviewPreview] = useState<ReviewPreview | null>(null);
  const [selectedPreviewImageIndex, setSelectedPreviewImageIndex] = useState(0);

  const normalizedSizeOptions = useMemo(() => {
    const options = product.sizeRange
      .split(/[\/,]/)
      .map((item) => item.trim())
      .filter(Boolean);

    return options.length > 0 ? options : ["선택안함"];
  }, [product.sizeRange]);

  return (
    <section className="space-y-12 py-4">
      <nav className="overflow-x-auto border-b border-slate-200 bg-white">
        <div className="flex min-w-max items-center gap-8 px-1 pt-3 text-sm">
          <a href="#product-description" className="pb-2 text-slate-500 transition-colors hover:text-slate-900">
            상품설명
          </a>
          <a href="#product-material-size" className="pb-2 text-slate-500 transition-colors hover:text-slate-900">
            소재 및 사이즈
          </a>
          <a href="#product-shipping-return" className="pb-2 text-slate-500 transition-colors hover:text-slate-900">
            배송/교환/반품
          </a>
          <a href="#product-reviews" className="pb-2 text-slate-500 transition-colors hover:text-slate-900">
            상품리뷰 ({reviewCount.toLocaleString("ko-KR")})
          </a>
          <a href="#product-qna" className="pb-2 text-slate-500 transition-colors hover:text-slate-900">
            Q&amp;A
          </a>
        </div>
      </nav>

      <article id="product-description" className="scroll-mt-28 space-y-4">
        <h2 className="text-2xl font-semibold tracking-[-0.01em] text-slate-900">상품 설명</h2>
        <p className="leading-7 text-slate-700">{detailedDescription}</p>
        <p className="leading-7 text-slate-700">편안한 착용감과 자연스러운 실루엣을 중심으로 제작된 상품입니다.</p>
      </article>

      <article className="space-y-4 border-y border-slate-200 py-8">
        <h3 className="text-lg font-bold text-slate-900">상세 이미지</h3>
        {detailDescriptionImages.length > 0 ? (
          <div className="space-y-4">
            {detailDescriptionImages.map((image, index) => (
              <div key={`${image}-${index}`} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image} alt={`${product.name} 상세 이미지 ${index + 1}`} className="h-auto w-full object-contain" />
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">등록된 상세 이미지가 없습니다.</div>
        )}
      </article>

      <article id="product-material-size" className="scroll-mt-28 grid gap-3 border-y border-slate-200 py-6 text-sm text-slate-700 md:grid-cols-2">
        <p><span className="font-semibold text-slate-900">소재</span><br />코튼 혼방</p>
        <p><span className="font-semibold text-slate-900">핏</span><br />레귤러핏 / 루즈핏</p>
        <p><span className="font-semibold text-slate-900">두께감 / 비침 / 신축성</span><br />보통 / 없음 / 약간</p>
        <p><span className="font-semibold text-slate-900">사이즈 범위</span><br />{product.sizeRange}</p>
      </article>

      <article id="product-shipping-return" className="scroll-mt-28 grid gap-6 border-b border-slate-200 pb-6 text-sm text-slate-700 md:grid-cols-2">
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
          </ul>
        </div>
      </article>

      <section id="product-reviews" className="scroll-mt-28 space-y-6 border-b border-slate-200 pb-10">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-semibold text-slate-900">상품리뷰</h3>
          <p className="text-sm text-slate-500">총 {reviewCount.toLocaleString("ko-KR")}개</p>
        </div>

        <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 lg:grid-cols-[280px_1fr]">
          <div className="space-y-2">
            <p className="text-sm text-slate-500">평균 평점</p>
            <p className="text-4xl font-semibold tracking-[-0.02em] text-slate-900">{reviewRating.toFixed(1)}</p>
            <p className="text-sm text-slate-500">리뷰 {reviewCount.toLocaleString("ko-KR")}개</p>
          </div>
          <div className="space-y-2">
            {ratingDistribution.map((row) => (
              <div key={row.score} className="flex items-center gap-3 text-sm text-slate-600">
                <span className="w-10">{row.score}점</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-slate-700" style={{ width: `${row.ratio}%` }} /></div>
                <span className="w-10 text-right text-slate-500">{row.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-medium text-slate-900">포토리뷰</p>
            <span className="text-xs text-slate-500">최근 리뷰 이미지</span>
          </div>
          {photoReviews.length > 0 ? (
            <div className="grid grid-cols-4 gap-2 md:grid-cols-8">
              {photoReviews.map((review) => (
                <button
                  key={`photo-review-${review.id}`}
                  type="button"
                  onClick={() => {
                    setSelectedReviewPreview({
                      imageUrls: review.imageUrls,
                      content: review.content,
                      reviewerName: review.reviewerName,
                      purchaseSize: review.purchaseSize,
                      createdAt: review.createdAt,
                    });
                    setSelectedPreviewImageIndex(0);
                  }}
                  className="aspect-square overflow-hidden rounded-lg border border-slate-200 bg-white"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={review.imageUrls[0] ?? ""} alt={`${product.name} 포토리뷰`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-xs text-slate-500">등록된 포토리뷰가 없습니다.</div>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <ProductReviewWriteButton productId={product.id} productName={product.name} sizeOptions={normalizedSizeOptions} />
          <Link href="/reviews" className="inline-flex h-11 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-900 hover:bg-slate-50">리뷰게시판</Link>
          <Link href="/photo-reviews" className="inline-flex h-11 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-900 hover:bg-slate-50">포토리뷰</Link>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-500">
                <th className="w-16 px-4 py-3 font-medium">번호</th>
                <th className="w-28 px-4 py-3 font-medium">작성자</th>
                <th className="w-24 px-4 py-3 font-medium">사이즈</th>
                <th className="px-4 py-3 font-medium">내용</th>
                <th className="w-24 px-4 py-3 font-medium">이미지</th>
                <th className="w-20 px-4 py-3 text-right font-medium">평점</th>
              </tr>
            </thead>
            <tbody>
              {reviews.length > 0 ? (
                reviews.map((review, index) => (
                  <tr key={review.id} className="border-b border-slate-100 text-slate-700 last:border-b-0">
                    <td className="px-4 py-3">{reviews.length - index}</td>
                    <td className="px-4 py-3">{review.reviewerName}</td>
                    <td className="px-4 py-3">{review.purchaseSize}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedReviewPreview({
                            imageUrls: review.imageUrls,
                            content: review.content,
                            reviewerName: review.reviewerName,
                            purchaseSize: review.purchaseSize,
                            createdAt: review.createdAt,
                          });
                          setSelectedPreviewImageIndex(0);
                        }}
                        className="text-left"
                      >
                        <p className="line-clamp-2 text-sm text-slate-800 hover:underline">{review.content || "리뷰 내용이 없습니다."}</p>
                        <p className="mt-1 text-xs text-slate-400">{review.createdAt ? new Date(review.createdAt).toLocaleDateString("ko-KR") : "-"}</p>
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      {review.imageUrls.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedReviewPreview({
                              imageUrls: review.imageUrls,
                              content: review.content,
                              reviewerName: review.reviewerName,
                              purchaseSize: review.purchaseSize,
                              createdAt: review.createdAt,
                            });
                            setSelectedPreviewImageIndex(0);
                          }}
                          className="h-14 w-14 overflow-hidden rounded-md border border-slate-200 bg-white"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={review.imageUrls[0]} alt={`${product.name} 리뷰 이미지`} className="h-full w-full object-cover" />
                        </button>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-right">★ {review.rating.toFixed(1)}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-slate-500">등록된 리뷰가 없습니다.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section id="product-qna" className="scroll-mt-28 space-y-4 border-b border-slate-200 pb-10">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-semibold text-slate-900">Q&amp;A</h3>
          <button type="button" className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-900 hover:bg-slate-50">상품 문의하기</button>
        </div>
      </section>

      {selectedReviewPreview ? (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/45 px-4" onClick={() => setSelectedReviewPreview(null)}>
          <div className="w-full max-w-[760px] space-y-4 rounded-xl border border-slate-200 bg-white p-5" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div className="text-sm text-slate-500">
                <p>작성자: {selectedReviewPreview.reviewerName}</p>
                <p>구매사이즈: {selectedReviewPreview.purchaseSize}</p>
                <p>{selectedReviewPreview.createdAt ? new Date(selectedReviewPreview.createdAt).toLocaleString("ko-KR") : "-"}</p>
              </div>
              <button type="button" onClick={() => setSelectedReviewPreview(null)} className="rounded-md px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-900">닫기</button>
            </div>

            {selectedReviewPreview.imageUrls.length > 0 ? (
              <div className="space-y-3">
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={selectedReviewPreview.imageUrls[selectedPreviewImageIndex]} alt="리뷰 이미지" className="h-auto max-h-[420px] w-full object-contain" />
                </div>
                <div className="grid grid-cols-6 gap-2">
                  {selectedReviewPreview.imageUrls.map((image, index) => (
                    <button
                      key={`preview-image-${image}-${index}`}
                      type="button"
                      onClick={() => setSelectedPreviewImageIndex(index)}
                      className={`aspect-square overflow-hidden rounded-md border ${index === selectedPreviewImageIndex ? "border-slate-900" : "border-slate-200"}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={image} alt={`리뷰 이미지 ${index + 1}`} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">{selectedReviewPreview.content || "리뷰 내용이 없습니다."}</p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
