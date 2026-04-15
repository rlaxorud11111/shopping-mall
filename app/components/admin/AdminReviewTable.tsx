"use client";

/* eslint-disable @next/next/no-img-element */

import type { FormEvent } from "react";
import type { AdminReviewListItem } from "@/lib/admin";

type AdminReviewTableProps = {
  reviews: AdminReviewListItem[];
  onDeleteReview: (reviewId: string, formData: FormData) => Promise<void>;
  onProcessReport: (reviewId: string, formData: FormData) => Promise<void>;
};

type ParsedReviewContent = {
  content: string;
  optionSize: string | null;
};

function parseReviewContent(rawContent: string): ParsedReviewContent {
  if (!rawContent) {
    return { content: "", optionSize: null };
  }

  let cursor = rawContent;

  if (cursor.startsWith("[[ANON]]")) {
    cursor = cursor.slice("[[ANON]]".length);
  }

  if (cursor.startsWith("[[NAME:")) {
    const markerEnd = cursor.indexOf("]]", "[[NAME:".length);
    if (markerEnd > "[[NAME:".length) {
      cursor = cursor.slice(markerEnd + 2);
    }
  }

  let optionSize: string | null = null;
  if (cursor.startsWith("[[SIZE:")) {
    const markerEnd = cursor.indexOf("]]", "[[SIZE:".length);
    if (markerEnd > "[[SIZE:".length) {
      const parsedSize = cursor.slice("[[SIZE:".length, markerEnd).trim();
      optionSize = parsedSize || null;
      cursor = cursor.slice(markerEnd + 2);
    }
  }

  return {
    content: cursor.trim(),
    optionSize,
  };
}

function renderStars(rating: number) {
  const rounded = Math.max(1, Math.min(5, Math.round(rating)));
  return "★".repeat(rounded) + "☆".repeat(5 - rounded);
}

function toReportLabel(review: AdminReviewListItem) {
  if (review.reportCount <= 0 || review.reportStatus === "none") {
    return null;
  }

  const statusLabel = review.reportStatus === "pending" ? "대기중" : review.reportStatus === "resolved" ? "처리완료" : "반려";
  return `🚨 신고 ${review.reportCount}건 (${statusLabel})`;
}

function handleDeleteConfirm(event: FormEvent<HTMLFormElement>) {
  const ok = window.confirm("리뷰를 삭제하시겠습니까? 삭제 후 복구할 수 없습니다.");
  if (!ok) {
    event.preventDefault();
  }
}

export default function AdminReviewTable({ reviews, onDeleteReview, onProcessReport }: AdminReviewTableProps) {
  if (reviews.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center">
        <p className="text-sm text-slate-500">조건에 맞는 리뷰가 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left text-slate-500">
            <th className="w-[60%] px-4 py-3 font-medium">리뷰 정보</th>
            <th className="w-[12%] px-4 py-3 text-center font-medium">포토</th>
            <th className="w-[16%] px-4 py-3 text-center font-medium">신고 처리</th>
            <th className="w-[12%] px-4 py-3 text-center font-medium">삭제</th>
          </tr>
        </thead>
        <tbody>
          {reviews.map((review) => {
            const parsed = parseReviewContent(review.content);
            const reportLabel = toReportLabel(review);

            return (
              <tr key={review.id} className="border-b border-slate-100 align-top text-slate-700 last:border-b-0">
                <td className="px-4 py-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <p className="font-semibold text-slate-900">{review.productName}</p>
                      <p className="text-amber-600">{renderStars(review.rating)}</p>
                      <p className="text-sm text-slate-700">{review.reviewerName}</p>
                      <p className="ml-auto text-xs text-slate-500">{new Date(review.createdAt).toLocaleDateString("ko-KR")}</p>
                    </div>

                    <div className="space-y-1.5 leading-6">
                      <p className="whitespace-pre-line break-words text-slate-800">{parsed.content || "(리뷰 내용 없음)"}</p>
                      {parsed.optionSize ? <p className="text-xs text-slate-500">옵션: {parsed.optionSize}</p> : null}
                    </div>

                    {reportLabel ? <p className="text-xs font-medium text-rose-600">{reportLabel}</p> : null}
                    {review.latestReportReason ? <p className="text-xs text-rose-500">신고사유: {review.latestReportReason}</p> : null}
                  </div>
                </td>

                <td className="px-4 py-4 text-center">
                  {review.hasPhoto && review.imageUrl ? (
                    <a href={review.imageUrl} target="_blank" rel="noreferrer" className="inline-block">
                      <img src={review.imageUrl} alt="리뷰 이미지" className="mx-auto h-16 w-16 rounded-md border border-slate-200 object-cover" />
                    </a>
                  ) : (
                    <span className="text-xs text-slate-400">-</span>
                  )}
                </td>

                <td className="px-4 py-4 text-center">
                  <form action={onProcessReport.bind(null, review.id)} className="inline-flex items-center gap-1.5">
                    <button
                      type="submit"
                      name="action"
                      value="resolved"
                      className="h-8 rounded-md bg-blue-600 px-2.5 text-xs font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                      disabled={review.reportStatus !== "pending"}
                    >
                      승인
                    </button>
                    <button
                      type="submit"
                      name="action"
                      value="rejected"
                      className="h-8 rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-400"
                      disabled={review.reportStatus !== "pending"}
                    >
                      반려
                    </button>
                  </form>
                </td>

                <td className="px-4 py-4 text-center">
                  <form action={onDeleteReview.bind(null, review.id)} onSubmit={handleDeleteConfirm}>
                    <button type="submit" className="h-8 rounded-md border border-rose-300 bg-white px-2.5 text-xs font-medium text-rose-700 hover:bg-rose-50">
                      삭제
                    </button>
                  </form>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
