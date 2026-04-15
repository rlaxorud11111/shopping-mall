"use client";

import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";

const ANONYMOUS_REVIEW_MARKER = "[[ANON]]";
const NAME_REVIEW_MARKER_PREFIX = "[[NAME:";

type ProductReviewWriteButtonProps = {
  productId: string;
  productName: string;
  sizeOptions: string[];
};

function StarRating({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={`review-star-${star}`}
          type="button"
          onClick={() => onChange(star)}
          className={`text-xl leading-none transition-colors ${star <= value ? "text-amber-400" : "text-slate-300 hover:text-slate-400"}`}
          aria-label={`${star}점 선택`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

export default function ProductReviewWriteButton({ productId, productName, sizeOptions }: ProductReviewWriteButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState("");
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [purchaseSize, setPurchaseSize] = useState(sizeOptions[0] ?? "선택안함");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const router = useRouter();

  const fileLabel = useMemo(() => {
    if (imageFiles.length === 0) return "사진 첨부 (선택, 여러장 가능)";
    if (imageFiles.length === 1) return imageFiles[0].name;
    return `${imageFiles.length}장 선택됨`;
  }, [imageFiles]);

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextFiles = Array.from(event.target.files ?? []);
    setImageFiles(nextFiles.slice(0, 6));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const supabase = getSupabaseClient();
    if (!supabase) {
      setErrorMessage("리뷰 등록을 위한 설정이 준비되지 않았습니다.");
      return;
    }

    if (!content.trim()) {
      setErrorMessage("리뷰 내용을 입력해주세요.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) {
        setErrorMessage("리뷰 등록은 로그인 후 이용 가능합니다.");
        return;
      }

      const uploadedImageUrls: string[] = [];

      for (const imageFile of imageFiles) {
        const extension = imageFile.name.includes(".") ? imageFile.name.split(".").pop() : "jpg";
        const safeExt = (extension || "jpg").toLowerCase();
        const filePath = `review-images/${productId}/${authData.user.id}-${Date.now()}-${uploadedImageUrls.length}.${safeExt}`;

        const { error: uploadError } = await supabase.storage.from("product-images").upload(filePath, imageFile, {
          upsert: false,
          contentType: imageFile.type || "image/jpeg",
        });

        if (uploadError) {
          setErrorMessage("리뷰 이미지를 업로드하지 못했습니다.");
          return;
        }

        const { data: publicUrlData } = supabase.storage.from("product-images").getPublicUrl(filePath);
        if (publicUrlData.publicUrl) {
          uploadedImageUrls.push(publicUrlData.publicUrl);
        }
      }

      const imageUrl = uploadedImageUrls.join("|");

      const normalizedContent = content.trim();
      const sizeMarker = `[[SIZE:${purchaseSize || "선택안함"}]]`;
      const rawProfileName = typeof authData.user.user_metadata?.name === "string" ? authData.user.user_metadata.name.trim() : "";
      const safeProfileName = rawProfileName.replace(/\]\]/g, "").trim();
      const nameMarker = safeProfileName ? `${NAME_REVIEW_MARKER_PREFIX}${safeProfileName}]]` : "";
      const storedContent = `${isAnonymous ? ANONYMOUS_REVIEW_MARKER : ""}${nameMarker}${sizeMarker}${normalizedContent}`;
      const reviewTitle = normalizedContent.slice(0, 30);

      const { error: insertError } = await supabase.from("product_reviews").insert({
        product_id: productId,
        user_id: authData.user.id,
        title: reviewTitle,
        content: storedContent,
        rating,
        image_url: imageUrl,
      });

      if (insertError) {
        const tableMissing = insertError.message.includes("Could not find the table") || insertError.message.includes("does not exist");
        if (tableMissing) {
          setErrorMessage("리뷰 테이블이 아직 생성되지 않았습니다. 관리자에게 문의해주세요.");
          return;
        }

        setErrorMessage(insertError.message || "리뷰를 등록하지 못했습니다. 잠시 후 다시 시도해주세요.");
        return;
      }

      setIsOpen(false);
      setContent("");
      setImageFiles([]);
      setRating(5);
      setIsAnonymous(false);
      setPurchaseSize(sizeOptions[0] ?? "선택안함");
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)} className="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-900 hover:bg-slate-50">
        리뷰 등록
      </button>

      {isOpen ? (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/35 px-4">
          <div className="w-full max-w-[560px] rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-start justify-between">
              <div>
                <h4 className="text-lg font-semibold text-slate-900">리뷰 등록</h4>
                <p className="mt-1 text-sm text-slate-500">{productName}</p>
              </div>
              <button type="button" onClick={() => setIsOpen(false)} className="rounded-md px-2 py-1 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-900">
                닫기
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-900">별점</p>
                <StarRating value={rating} onChange={setRating} />
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-900">구매 사이즈</p>
                <select value={purchaseSize} onChange={(event) => setPurchaseSize(event.target.value)} className="h-10 w-full rounded-md border border-slate-200 px-3 text-sm text-slate-900">
                  {sizeOptions.map((size) => (
                    <option key={`review-size-${size}`} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-900">리뷰 내용</p>
                <textarea
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  rows={5}
                  placeholder="상품 후기를 작성해주세요."
                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-300"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={isAnonymous} onChange={(event) => setIsAnonymous(event.target.checked)} className="h-4 w-4" />
                익명으로 작성
              </label>

              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-900">포토리뷰</p>
                <label className="flex h-10 cursor-pointer items-center rounded-md border border-slate-200 px-3 text-sm text-slate-600 hover:bg-slate-50">
                  <input type="file" accept="image/*" multiple onChange={handleImageChange} className="hidden" />
                  {fileLabel}
                </label>
                <p className="text-xs text-slate-400">사진 첨부 시 포토리뷰에도 자동 노출됩니다.</p>
              </div>

              {errorMessage ? <p className="text-sm text-rose-600">{errorMessage}</p> : null}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button type="button" onClick={() => setIsOpen(false)} className="h-10 rounded-md border border-slate-200 px-4 text-sm text-slate-700 hover:bg-slate-50">
                  취소
                </button>
                <button type="submit" disabled={isSubmitting} className="h-10 rounded-md bg-slate-900 px-4 text-sm font-medium text-white disabled:opacity-60">
                  {isSubmitting ? "등록 중..." : "등록"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
