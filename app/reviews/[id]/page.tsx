import Link from "next/link";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { deleteMyProductReview, getReviewPostDetail, reportProductReview, updateMyProductReview } from "@/lib/community";
import { createServerSupabaseClient } from "@/lib/supabase-server";

type ReviewDetailPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ edit?: string; error?: string; reported?: string }>;
};

async function updateReviewAction(id: string, formData: FormData) {
  "use server";

  const content = String(formData.get("content") ?? "").trim();
  const rating = Number(formData.get("rating") ?? 5);
  const source = String(formData.get("source") ?? "") as "product_reviews" | "qna";
  const keepExistingImage = formData.get("keepExistingImage") === "1";
  const imageFile = formData.get("imageFile");

  if (!content || Number.isNaN(rating) || rating < 1 || rating > 5) {
    redirect(`/reviews/${id}?edit=1&error=invalid`);
  }

  try {
    let imageUrl: string | null | undefined = undefined;

    if (!keepExistingImage) {
      imageUrl = "";
    }

    if (imageFile instanceof File && imageFile.size > 0) {
      if (!imageFile.type.startsWith("image/")) {
        redirect(`/reviews/${id}?edit=1&error=invalid`);
      }

      const supabase = await createServerSupabaseClient();
      if (!supabase) {
        redirect(`/reviews/${id}?edit=1&error=failed`);
      }

      const extension = imageFile.name.includes(".") ? imageFile.name.split(".").pop()?.toLowerCase() : "jpg";
      const safeExtension = extension && extension.length <= 5 ? extension : "jpg";
      const filename = `review-images/edit-${id}-${Date.now()}.${safeExtension}`;
      const bytes = new Uint8Array(await imageFile.arrayBuffer());

      const { error: uploadError } = await supabase.storage.from("product-images").upload(filename, bytes, {
        upsert: true,
        contentType: imageFile.type || "image/jpeg",
      });

      if (uploadError) {
        redirect(`/reviews/${id}?edit=1&error=failed`);
      }

      const { data } = supabase.storage.from("product-images").getPublicUrl(filename);
      imageUrl = data.publicUrl ?? "";
    }

    await updateMyProductReview(id, { content, rating, source, imageUrl });
  } catch {
    redirect(`/reviews/${id}?edit=1&error=failed`);
  }

  revalidatePath(`/reviews/${id}`);
  revalidatePath("/reviews");
  revalidatePath("/photo-reviews");
  redirect(`/reviews/${id}`);
}

async function deleteReviewAction(id: string) {
  "use server";

  try {
    await deleteMyProductReview(id);
  } catch {
    redirect(`/reviews/${id}?error=failed`);
  }

  revalidatePath("/reviews");
  revalidatePath("/photo-reviews");
  redirect("/reviews");
}

async function reportReviewAction(id: string, formData: FormData) {
  "use server";

  const reason = String(formData.get("reason") ?? "").trim();

  try {
    await reportProductReview(id, reason);
  } catch (error) {
    const message = error instanceof Error ? error.message : "failed";

    if (message === "not-authenticated") {
      redirect(`/login?next=${encodeURIComponent(`/reviews/${id}`)}`);
    }

    if (message === "invalid-reason") {
      redirect(`/reviews/${id}?error=report-reason-required`);
    }

    if (message === "already-reported") {
      redirect(`/reviews/${id}?error=already-reported`);
    }

    if (message === "own-review") {
      redirect(`/reviews/${id}?error=report-own-review`);
    }

    if (message === "report-table-missing") {
      redirect(`/reviews/${id}?error=report-table-missing`);
    }

    redirect(`/reviews/${id}?error=report-failed`);
  }

  revalidatePath(`/reviews/${id}`);
  revalidatePath("/reviews");
  revalidatePath("/photo-reviews");
  redirect(`/reviews/${id}?reported=1`);
}

function toDateLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("ko-KR");
}

export default async function ReviewDetailPage({ params, searchParams }: ReviewDetailPageProps) {
  const { id } = await params;
  const query = await searchParams;
  const post = await getReviewPostDetail(id);

  if (!post) {
    notFound();
  }

  const isEditMode = query.edit === "1";
  const hasError =
    query.error === "invalid" ||
    query.error === "failed" ||
    query.error === "report-failed" ||
    query.error === "already-reported" ||
    query.error === "report-reason-required" ||
    query.error === "report-own-review" ||
    query.error === "report-table-missing";
  const isReported = query.reported === "1";

  return (
    <section className="mx-auto w-full max-w-[1200px] space-y-6 bg-white px-4 py-10 text-slate-900 lg:px-8">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <h1 className="text-2xl font-semibold">리뷰 상세</h1>
        <Link href="/reviews" className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50">
          목록으로
        </Link>
      </div>

      {isReported ? <p className="text-sm text-emerald-600">신고가 접수되었습니다. 관리자 확인 후 처리됩니다.</p> : null}
      {hasError ? (
        <p className="text-sm text-rose-600">
          {query.error === "invalid"
            ? "입력값을 확인해주세요."
            : query.error === "report-reason-required"
              ? "신고 사유를 2자 이상 입력해주세요."
              : query.error === "already-reported"
                ? "이미 신고 접수된 리뷰입니다."
                : query.error === "report-own-review"
                  ? "본인 리뷰는 신고할 수 없습니다."
                  : query.error === "report-table-missing"
                    ? "신고 테이블이 아직 생성되지 않았습니다. 관리자에게 문의해주세요."
                    : "요청 처리 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요."}
        </p>
      ) : null}

      <article className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <header className="space-y-2 border-b border-slate-200 pb-3">
          <h2 className="text-xl font-semibold text-slate-900">{post.title}</h2>
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
            <span>작성자: {post.author}</span>
            <span>작성일: {toDateLabel(post.createdAt)}</span>
            <span>별점: {post.rating.toFixed(1)}</span>
            <span>조회수: {post.viewCount.toLocaleString("ko-KR")}</span>
          </div>
        </header>

        {isEditMode && post.canEdit ? (
          <form action={updateReviewAction.bind(null, post.id)} className="space-y-4">
            <input type="hidden" name="source" value={post.source} />
            <div className="space-y-1">
              <label htmlFor="rating" className="text-sm font-medium text-slate-900">
                별점
              </label>
              <select id="rating" name="rating" defaultValue={String(Math.max(1, Math.min(5, Math.round(post.rating || 5))))} className="h-10 w-28 rounded-md border border-slate-200 px-3 text-sm">
                <option value="5">5점</option>
                <option value="4">4점</option>
                <option value="3">3점</option>
                <option value="2">2점</option>
                <option value="1">1점</option>
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="content" className="text-sm font-medium text-slate-900">
                내용
              </label>
              <textarea id="content" name="content" defaultValue={post.content} rows={8} className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-900">리뷰 이미지</p>
              {post.imageUrl ? (
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={post.imageUrl} alt="기존 리뷰 이미지" className="h-auto w-full object-contain" />
                </div>
              ) : null}
              <label className="inline-flex h-10 cursor-pointer items-center rounded-md border border-slate-200 px-3 text-sm text-slate-700 hover:bg-slate-50">
                <input type="file" name="imageFile" accept="image/*" className="hidden" />
                새 이미지 업로드
              </label>
              <label className="inline-flex items-center gap-2 text-sm text-slate-600">
                <input type="checkbox" name="keepExistingImage" value="1" defaultChecked className="h-4 w-4" />
                기존 이미지 유지
              </label>
            </div>
            <div className="flex items-center justify-end gap-2">
              <Link href={`/reviews/${post.id}`} className="h-10 rounded-md border border-slate-200 px-4 text-sm leading-10 text-slate-700 hover:bg-slate-50">
                취소
              </Link>
              <button type="submit" className="h-10 rounded-md bg-slate-900 px-4 text-sm font-medium text-white">
                수정 저장
              </button>
            </div>
          </form>
        ) : (
          <>
            <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">{post.content || "내용이 없습니다."}</p>
            {post.imageUrl ? (
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={post.imageUrl} alt="리뷰 이미지" className="h-auto w-full object-contain" />
              </div>
            ) : null}

            <div className="pt-2">
              {post.canEdit ? (
                <div className="flex items-center justify-end gap-2">
                  <Link href={`/reviews/${post.id}?edit=1`} className="h-10 rounded-md border border-slate-200 px-4 text-sm leading-10 text-slate-700 hover:bg-slate-50">
                    수정
                  </Link>
                  <form action={deleteReviewAction.bind(null, post.id)}>
                    <button type="submit" className="h-10 rounded-md bg-rose-600 px-4 text-sm font-medium text-white hover:bg-rose-700">
                      삭제
                    </button>
                  </form>
                </div>
              ) : (
                <form action={reportReviewAction.bind(null, post.id)} className="space-y-2 rounded-lg border border-slate-200 p-3">
                  <p className="text-sm font-medium text-slate-900">리뷰 신고하기</p>
                  <input
                    name="reason"
                    placeholder="신고 사유를 입력해주세요 (2자 이상)"
                    className="h-10 w-full rounded-md border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-900"
                  />
                  <div className="flex justify-end">
                    <button type="submit" className="h-9 rounded-md border border-rose-300 px-3 text-sm text-rose-700 hover:bg-rose-50">
                      신고 접수
                    </button>
                  </div>
                </form>
              )}
            </div>
          </>
        )}
      </article>
    </section>
  );
}
