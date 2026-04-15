"use client";

import Link from "next/link";
import { useState } from "react";
import type { CommunityPost, CommunitySearchField } from "@/lib/community";

type CommunityBoardPageProps = {
  title: string;
  currentPath: "/qna" | "/reviews" | "/photo-reviews";
  posts: CommunityPost[];
  totalCount: number;
  page: number;
  pageSize: number;
  field: CommunitySearchField;
  query: string;
  mineOnly?: boolean;
};

function buildPageHref(pathname: string, field: CommunitySearchField, query: string, page: number, mineOnly?: boolean) {
  const params = new URLSearchParams();
  if (field) params.set("field", field);
  if (query) params.set("q", query);
  if (mineOnly) params.set("mine", "1");
  if (page > 1) params.set("page", String(page));

  const queryString = params.toString();
  return queryString ? `${pathname}?${queryString}` : pathname;
}

function formatDate(value: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("ko-KR");
}

export default function CommunityBoardPage({
  title,
  currentPath,
  posts,
  totalCount,
  page,
  pageSize,
  field,
  query,
  mineOnly,
}: CommunityBoardPageProps) {
  const [selectedPostPreview, setSelectedPostPreview] = useState<CommunityPost | null>(null);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const startNumber = totalCount - (page - 1) * pageSize;
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <section className="mx-auto w-full max-w-[1200px] space-y-8 bg-white px-4 py-10 text-slate-900 lg:px-8">
      <header className="space-y-4 border-b border-slate-200 pb-4">
        <h1 className="text-3xl font-semibold tracking-[-0.01em]">{title}</h1>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/products" className="text-slate-500 transition-colors hover:text-slate-900">
            공지사항
          </Link>
          <span className="text-slate-300">|</span>
          <Link href="/products" className="text-slate-500 transition-colors hover:text-slate-900">
            FAQ
          </Link>
          <span className="text-slate-300">|</span>
          <Link href="/qna" className={currentPath === "/qna" ? "font-semibold text-slate-900" : "text-slate-500 transition-colors hover:text-slate-900"}>
            Q&amp;A
          </Link>
          <span className="text-slate-300">|</span>
          <Link
            href="/reviews"
            className={currentPath === "/reviews" ? "font-semibold text-slate-900" : "text-slate-500 transition-colors hover:text-slate-900"}
          >
            리뷰게시판
          </Link>
          <span className="text-slate-300">|</span>
          <Link
            href="/photo-reviews"
            className={currentPath === "/photo-reviews" ? "font-semibold text-slate-900" : "text-slate-500 transition-colors hover:text-slate-900"}
          >
            포토리뷰
          </Link>
        </nav>
      </header>

      <section className="rounded-lg border border-slate-200 bg-white p-4">
        <form className="flex flex-col gap-3 sm:flex-row">
          <select name="field" defaultValue={field} className="h-10 rounded-md border border-slate-200 px-3 text-sm text-slate-700">
            <option value="writer">작성자</option>
            <option value="title">제목</option>
            <option value="content">내용</option>
          </select>
          <input
            type="text"
            name="q"
            defaultValue={query}
            placeholder="검색어를 입력하세요"
            className="h-10 flex-1 rounded-md border border-slate-200 px-3 text-sm text-slate-900 outline-none ring-0 placeholder:text-slate-400 focus:border-slate-300"
          />
          <label className="inline-flex h-10 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm text-slate-600">
            <input type="checkbox" name="mine" value="1" defaultChecked={mineOnly} className="h-4 w-4" />
            내 글만
          </label>
          <button type="submit" className="h-10 rounded-md bg-slate-900 px-4 text-sm font-medium text-white transition-colors hover:bg-black">
            검색
          </button>
        </form>
      </section>

      <section className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full min-w-[980px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-500">
              <th className="w-20 px-4 py-3 font-medium">번호</th>
              {currentPath === "/photo-reviews" ? <th className="w-24 px-4 py-3 font-medium">이미지</th> : null}
              <th className="px-4 py-3 font-medium">제목 / 내용</th>
              <th className="w-32 px-4 py-3 font-medium">날짜</th>
              <th className="w-40 px-4 py-3 font-medium">작성자</th>
              <th className="w-24 px-4 py-3 text-right font-medium">조회수</th>
            </tr>
          </thead>
          <tbody>
            {posts.length > 0 ? (
              posts.map((post, index) => (
                <tr key={post.id} className="border-b border-slate-100 text-slate-700 transition-colors hover:bg-slate-50 last:border-b-0">
                  <td className="px-4 py-3">{startNumber - index}</td>
                  {currentPath === "/photo-reviews" ? (
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => setSelectedPostPreview(post)} className="h-16 w-16 overflow-hidden rounded-md border border-slate-200 bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={post.imageUrl ?? ""} alt="포토리뷰" className="h-full w-full object-cover" />
                      </button>
                    </td>
                  ) : null}
                  <td className="px-4 py-3">
                    {currentPath === "/qna" ? (
                      <span className="text-slate-800">{post.title}</span>
                    ) : (
                      <Link href={`/reviews/${post.id}`} className="text-slate-800 hover:underline">
                        {post.title}
                      </Link>
                    )}
                    <button type="button" onClick={() => setSelectedPostPreview(post)} className="mt-1 line-clamp-2 text-left text-xs text-slate-500 hover:underline">
                      {post.content || "-"}
                    </button>
                  </td>
                  <td className="px-4 py-3">{formatDate(post.createdAt)}</td>
                  <td className="px-4 py-3">{post.author}</td>
                  <td className="px-4 py-3 text-right">{post.viewCount.toLocaleString("ko-KR")}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={currentPath === "/photo-reviews" ? 6 : 5} className="px-4 py-14 text-center text-sm text-slate-500">
                  게시글이 없습니다.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <nav className="flex items-center justify-center gap-2">
        {pages.map((pageNumber) => (
          <Link
            key={`page-${pageNumber}`}
            href={buildPageHref(currentPath, field, query, pageNumber, mineOnly)}
            className={`min-w-9 rounded-md px-3 py-1.5 text-center text-sm transition-colors ${
              pageNumber === page ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            }`}
          >
            {pageNumber}
          </Link>
        ))}
      </nav>

      {selectedPostPreview ? (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/45 px-4" onClick={() => setSelectedPostPreview(null)}>
          <div className="w-full max-w-[680px] space-y-4 rounded-xl border border-slate-200 bg-white p-5" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div className="text-sm text-slate-500">
                <p>작성자: {selectedPostPreview.author}</p>
                <p>{formatDate(selectedPostPreview.createdAt)}</p>
              </div>
              <button type="button" onClick={() => setSelectedPostPreview(null)} className="rounded-md px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-900">
                닫기
              </button>
            </div>

            <h3 className="text-lg font-semibold text-slate-900">{selectedPostPreview.title}</h3>

            {selectedPostPreview.imageUrl ? (
              <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={selectedPostPreview.imageUrl} alt="리뷰 이미지" className="h-auto w-full object-contain" />
              </div>
            ) : null}

            <p className="whitespace-pre-wrap text-sm leading-7 text-slate-700">{selectedPostPreview.content || "내용이 없습니다."}</p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
