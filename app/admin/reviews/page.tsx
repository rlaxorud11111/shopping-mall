import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import AdminReviewTable from "@/app/components/admin/AdminReviewTable";
import { deleteAdminReview, getAdminReviewSummary, getAdminReviews, processAdminReviewReport } from "@/lib/admin";

type AdminReviewsPageProps = {
  searchParams: Promise<{
    q?: string;
    type?: string;
    reportStatus?: string;
    sort?: string;
    saved?: string;
    error?: string;
  }>;
};

async function deleteReviewAction(q: string, type: string, reportStatus: string, sort: string, reviewId: string, formData: FormData) {
  "use server";

  void formData;

  const query = new URLSearchParams();
  if (q) query.set("q", q);
  if (type && type !== "all") query.set("type", type);
  if (reportStatus && reportStatus !== "all") query.set("reportStatus", reportStatus);
  if (sort && sort !== "newest") query.set("sort", sort);

  try {
    await deleteAdminReview(reviewId);
  } catch {
    query.set("error", "delete-failed");
    redirect(`/admin/reviews${query.toString() ? `?${query.toString()}` : ""}`);
  }

  query.set("saved", "1");
  revalidatePath("/admin");
  revalidatePath("/admin/reviews");
  redirect(`/admin/reviews${query.toString() ? `?${query.toString()}` : ""}`);
}

async function processReportAction(q: string, type: string, reportStatus: string, sort: string, reviewId: string, formData: FormData) {
  "use server";

  const action = String(formData.get("action") ?? "").trim();
  const query = new URLSearchParams();
  if (q) query.set("q", q);
  if (type && type !== "all") query.set("type", type);
  if (reportStatus && reportStatus !== "all") query.set("reportStatus", reportStatus);
  if (sort && sort !== "newest") query.set("sort", sort);

  if (action !== "resolved" && action !== "rejected") {
    query.set("error", "invalid-action");
    redirect(`/admin/reviews${query.toString() ? `?${query.toString()}` : ""}`);
  }

  try {
    await processAdminReviewReport(reviewId, action);
  } catch {
    query.set("error", "report-failed");
    redirect(`/admin/reviews${query.toString() ? `?${query.toString()}` : ""}`);
  }

  query.set("saved", "1");
  revalidatePath("/admin");
  revalidatePath("/admin/reviews");
  redirect(`/admin/reviews${query.toString() ? `?${query.toString()}` : ""}`);
}

export default async function AdminReviewsPage({ searchParams }: AdminReviewsPageProps) {
  const resolvedSearchParams = await searchParams;

  const q = resolvedSearchParams.q?.trim() ?? "";
  const type = resolvedSearchParams.type?.trim() || "all";
  const reportStatus = resolvedSearchParams.reportStatus?.trim() || "all";
  const sort = resolvedSearchParams.sort?.trim() || "newest";

  const isSaved = resolvedSearchParams.saved === "1";
  const hasError =
    resolvedSearchParams.error === "delete-failed" ||
    resolvedSearchParams.error === "invalid-action" ||
    resolvedSearchParams.error === "report-failed";

  const [summary, reviews] = await Promise.all([
    getAdminReviewSummary(),
    getAdminReviews({ q, type, reportStatus, sort }),
  ]);

  const onDeleteReview = deleteReviewAction.bind(null, q, type, reportStatus, sort);
  const onProcessReport = processReportAction.bind(null, q, type, reportStatus, sort);

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900">리뷰 관리</h2>
        <p className="mt-1 text-sm text-slate-500">리뷰 목록 조회, 리뷰 삭제, 신고 처리, 포토리뷰 관리를 수행합니다.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">전체 리뷰</p>
          <p className="mt-1 text-xl font-semibold text-slate-900">{summary.totalReviews}건</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">포토리뷰</p>
          <p className="mt-1 text-xl font-semibold text-slate-900">{summary.totalPhotoReviews}건</p>
        </div>
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
          <p className="text-xs text-rose-600">신고 대기</p>
          <p className="mt-1 text-xl font-semibold text-rose-700">{summary.pendingReports}건</p>
        </div>
      </div>

      {isSaved ? <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">리뷰 관리 작업이 반영되었습니다.</p> : null}
      {hasError ? <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">요청 처리 중 오류가 발생했습니다.</p> : null}

      <form className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-[1fr_160px_180px_180px_auto] md:items-end">
        <div className="space-y-1">
          <label htmlFor="q" className="text-xs text-slate-500">
            리뷰 검색
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="상품명/작성자/내용"
            className="h-12 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-900"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="type" className="text-xs text-slate-500">
            리뷰 유형
          </label>
          <select id="type" name="type" defaultValue={type} className="h-12 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-900">
            <option value="all">전체</option>
            <option value="text">일반리뷰</option>
            <option value="photo">포토리뷰</option>
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="reportStatus" className="text-xs text-slate-500">
            신고 상태
          </label>
          <select
            id="reportStatus"
            name="reportStatus"
            defaultValue={reportStatus}
            className="h-12 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-900"
          >
            <option value="all">전체</option>
            <option value="none">신고없음</option>
            <option value="pending">신고대기</option>
            <option value="resolved">처리완료</option>
            <option value="rejected">반려</option>
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="sort" className="text-xs text-slate-500">
            정렬
          </label>
          <select id="sort" name="sort" defaultValue={sort} className="h-12 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-900">
            <option value="newest">최신순</option>
            <option value="oldest">오래된순</option>
            <option value="rating-desc">평점 높은순</option>
            <option value="rating-asc">평점 낮은순</option>
            <option value="reports-desc">신고 많은순</option>
          </select>
        </div>

        <button type="submit" className="h-12 rounded-xl bg-slate-950 px-4 text-sm font-medium text-white hover:bg-slate-900">
          적용
        </button>
      </form>

      <AdminReviewTable reviews={reviews} onDeleteReview={onDeleteReview} onProcessReport={onProcessReport} />
    </section>
  );
}
