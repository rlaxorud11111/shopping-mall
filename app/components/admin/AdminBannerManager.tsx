"use client";

/* eslint-disable @next/next/no-img-element */

import { useMemo, useState } from "react";
import type { AdminHomeBannerItem } from "@/lib/admin";

type AdminBannerManagerProps = {
  banners: AdminHomeBannerItem[];
  initialEditId?: string;
  initialSavedMessage?: string;
  initialErrorMessage?: string;
  onSave: (formData: FormData) => Promise<void>;
  onDelete: (formData: FormData) => Promise<void>;
  onToggleActive: (formData: FormData) => Promise<void>;
};

const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80";

function getDefaultSortOrder(banners: AdminHomeBannerItem[]) {
  if (banners.length === 0) return 0;
  return Math.max(...banners.map((item) => item.sortOrder)) + 1;
}

function toPreviewUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return FALLBACK_IMAGE;
  return trimmed;
}

function isValidLinkInput(value: string) {
  if (!value) return true;
  if (value.startsWith("/")) return true;
  return /^https:\/\/[^\s]+$/i.test(value);
}

export default function AdminBannerManager({
  banners,
  initialEditId,
  initialSavedMessage,
  initialErrorMessage,
  onSave,
  onDelete,
  onToggleActive,
}: AdminBannerManagerProps) {
  const editingBanner = useMemo(() => banners.find((item) => item.id === initialEditId) ?? null, [banners, initialEditId]);

  const [editingId, setEditingId] = useState<string>(editingBanner?.id ?? "");
  const [title, setTitle] = useState(editingBanner?.title ?? "");
  const [subtitle, setSubtitle] = useState(editingBanner?.subtitle ?? "");
  const [imageUrl, setImageUrl] = useState(editingBanner?.imageUrl ?? "");
  const [linkUrl, setLinkUrl] = useState(editingBanner?.linkUrl ?? "");
  const [sortOrder, setSortOrder] = useState<number>(editingBanner?.sortOrder ?? getDefaultSortOrder(banners));
  const [isActive, setIsActive] = useState<boolean>(editingBanner?.isActive ?? true);

  const previewUrl = toPreviewUrl(imageUrl);
  const isLinkValid = isValidLinkInput(linkUrl.trim());

  const resetForm = () => {
    setEditingId("");
    setTitle("");
    setSubtitle("");
    setImageUrl("");
    setLinkUrl("");
    setSortOrder(getDefaultSortOrder(banners));
    setIsActive(true);
  };

  const fillFormWithBanner = (banner: AdminHomeBannerItem) => {
    setEditingId(banner.id);
    setTitle(banner.title);
    setSubtitle(banner.subtitle);
    setImageUrl(banner.imageUrl);
    setLinkUrl(banner.linkUrl ?? "");
    setSortOrder(banner.sortOrder);
    setIsActive(banner.isActive);
  };

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900">배너 / 메인 관리</h2>
        <p className="mt-1 text-sm text-slate-500">메인 배너 변경, 이미지 교체, 링크 설정, 순서 변경을 관리합니다.</p>
      </div>

      {initialSavedMessage ? <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{initialSavedMessage}</p> : null}
      {initialErrorMessage ? <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{initialErrorMessage}</p> : null}

      <article className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">{editingId ? "배너 수정" : "새 배너 추가"}</h3>
          {editingId ? (
            <button type="button" onClick={resetForm} className="h-9 rounded-md border border-slate-300 px-3 text-xs text-slate-700 hover:bg-slate-100">
              신규 입력으로 전환
            </button>
          ) : null}
        </div>

        <form action={onSave} className="grid gap-3 md:grid-cols-[1fr_1fr_220px]" encType="multipart/form-data">
          <input type="hidden" name="id" value={editingId} />

          <div className="space-y-1">
            <label className="text-xs text-slate-500">배너 제목</label>
            <input
              name="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="배너 제목"
              className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs text-slate-500">배너 부제목</label>
            <input
              name="subtitle"
              value={subtitle}
              onChange={(event) => setSubtitle(event.target.value)}
              placeholder="배너 부제목"
              className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs text-slate-500">순서</label>
            <input
              name="sortOrder"
              type="number"
              min={0}
              value={sortOrder}
              onChange={(event) => setSortOrder(Number(event.target.value))}
              className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm"
              required
            />
          </div>

          <div className="space-y-1 md:col-span-2">
            <label className="text-xs text-slate-500">이미지 URL</label>
            <input
              name="imageUrl"
              value={imageUrl}
              onChange={(event) => setImageUrl(event.target.value)}
              placeholder="https://..."
              className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs text-slate-500">이미지 파일 업로드</label>
            <label className="inline-flex h-11 w-full cursor-pointer items-center rounded-xl border border-slate-200 px-3 text-sm text-slate-700 hover:bg-slate-50">
              <input type="file" name="imageFile" accept="image/*" className="hidden" />
              파일 선택
            </label>
          </div>

          <div className="space-y-1 md:col-span-2">
            <label className="text-xs text-slate-500">링크 URL</label>
            <input
              name="linkUrl"
              value={linkUrl}
              onChange={(event) => setLinkUrl(event.target.value)}
              placeholder="/products 또는 https://..."
              className={`h-11 w-full rounded-xl border px-3 text-sm ${isLinkValid ? "border-slate-200" : "border-rose-300"}`}
            />
            {!isLinkValid ? <p className="text-xs text-rose-600">링크는 /경로 또는 https:// 형태만 허용됩니다.</p> : null}
          </div>

          <div className="space-y-1">
            <label className="text-xs text-slate-500">노출 여부</label>
            <label className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm text-slate-700">
              <input
                name="isActive"
                type="checkbox"
                value="1"
                checked={isActive}
                onChange={(event) => setIsActive(event.target.checked)}
                className="h-4 w-4"
              />
              노출 활성화
            </label>
          </div>

          <div className="md:col-span-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="mb-2 text-xs text-slate-500">이미지 미리보기</p>
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <img
                src={previewUrl}
                alt="배너 미리보기"
                className="h-[220px] w-full object-cover"
                onError={(event) => {
                  event.currentTarget.src = FALLBACK_IMAGE;
                }}
              />
            </div>
          </div>

          <div className="md:col-span-3 flex justify-end">
            <button type="submit" className="h-11 rounded-xl bg-slate-950 px-4 text-sm font-medium text-white hover:bg-slate-900" disabled={!isLinkValid}>
              {editingId ? "배너 수정 저장" : "배너 등록"}
            </button>
          </div>
        </form>
      </article>

      <article className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="text-base font-semibold text-slate-900">등록된 메인 배너</h3>

        {banners.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">등록된 배너가 없습니다. home_banners 테이블을 확인해주세요.</p>
        ) : (
          <div className="mt-3 space-y-3">
            {banners.map((banner) => (
              <div key={banner.id} className="rounded-xl border border-slate-200 p-3">
                <div className="grid gap-3 md:grid-cols-[160px_1fr_auto] md:items-center">
                  <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                    <img
                      src={banner.imageUrl}
                      alt={banner.title}
                      className="h-[110px] w-full object-cover"
                      onError={(event) => {
                        event.currentTarget.src = FALLBACK_IMAGE;
                      }}
                    />
                  </div>

                  <div className="space-y-1 text-sm">
                    <p className="font-semibold text-slate-900">{banner.title}</p>
                    <p className="text-xs text-slate-500">{banner.subtitle || "(부제목 없음)"}</p>
                    <p className="text-xs text-slate-600">링크: {banner.linkUrl || "(링크 없음)"}</p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>순서: {banner.sortOrder}</span>
                      <span>노출: {banner.isActive ? "ON" : "OFF"}</span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    <button
                      type="button"
                      onClick={() => fillFormWithBanner(banner)}
                      className="h-8 rounded-md border border-slate-300 px-3 text-xs text-slate-700 hover:bg-slate-100"
                    >
                      수정
                    </button>

                    <form action={onToggleActive}>
                      <input type="hidden" name="id" value={banner.id} />
                      <input type="hidden" name="isActive" value={banner.isActive ? "0" : "1"} />
                      <button type="submit" className="h-8 rounded-md border border-slate-300 px-3 text-xs text-slate-700 hover:bg-slate-100">
                        {banner.isActive ? "노출 끄기" : "노출 켜기"}
                      </button>
                    </form>

                    <form
                      action={onDelete}
                      onSubmit={(event) => {
                        const ok = window.confirm("배너를 삭제하시겠습니까? 삭제 후 복구할 수 없습니다.");
                        if (!ok) {
                          event.preventDefault();
                        }
                      }}
                    >
                      <input type="hidden" name="id" value={banner.id} />
                      <button type="submit" className="h-8 rounded-md border border-rose-300 px-3 text-xs text-rose-700 hover:bg-rose-50">
                        삭제
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </article>
    </section>
  );
}
