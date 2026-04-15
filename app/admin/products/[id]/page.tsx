import Link from "next/link";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { getAdminProductById, updateAdminProduct } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth-admin";
import { createServerSupabaseClient } from "@/lib/supabase-server";

type AdminProductDetailPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; error?: string; reason?: string }>;
};

async function uploadProductImageFile(file: File, productId: string, kind: "thumbnail" | "detail") {
  await requireAdmin();

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    throw new Error("Supabase 서버 클라이언트를 생성하지 못했습니다.");
  }

  const extension = file.name.includes(".") ? file.name.split(".").pop()?.toLowerCase() : "jpg";
  const safeExtension = extension && extension.length <= 5 ? extension : "jpg";
  const filename = `${productId}/${kind}-${Date.now()}.${safeExtension}`;

  const bytes = new Uint8Array(await file.arrayBuffer());

  const { error: uploadError } = await supabase.storage.from("product-images").upload(filename, bytes, {
    upsert: true,
    contentType: file.type || "image/jpeg",
  });

  if (uploadError) {
    throw new Error(`이미지 업로드 실패: ${uploadError.message}`);
  }

  const { data } = supabase.storage.from("product-images").getPublicUrl(filename);
  if (!data.publicUrl) {
    throw new Error("이미지 공개 URL을 생성하지 못했습니다.");
  }

  return data.publicUrl;
}

async function updateProductAction(productId: string, formData: FormData) {
  "use server";

  const name = String(formData.get("name") ?? "").trim();
  const brand = String(formData.get("brand") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const subcategory = String(formData.get("subcategory") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  let imageUrl = String(formData.get("imageUrl") ?? "").trim();
  const currentImageUrl = String(formData.get("currentImageUrl") ?? "").trim();
  let detailImageUrl = String(formData.get("detailImageUrl") ?? "").trim() || undefined;
  const isVisible = String(formData.get("isVisible") ?? "false") === "true";

  const priceRaw = Number(formData.get("price") ?? 0);
  const salePriceRaw = String(formData.get("salePrice") ?? "").trim();
  const salePrice = salePriceRaw ? Number(salePriceRaw) : null;

  const uploadedThumbnailImage = formData.get("thumbnailImageFile");
  const hasThumbnailFile = uploadedThumbnailImage instanceof File && uploadedThumbnailImage.size > 0;

  if (imageUrl && hasThumbnailFile) {
    redirect(`/admin/products/${productId}?error=invalid`);
  }

  if (!imageUrl && !hasThumbnailFile && currentImageUrl) {
    imageUrl = currentImageUrl;
  }

  if (!imageUrl && hasThumbnailFile) {
    if (!uploadedThumbnailImage.type.startsWith("image/")) {
      redirect(`/admin/products/${productId}?error=invalid`);
    }

    imageUrl = await uploadProductImageFile(uploadedThumbnailImage, productId, "thumbnail");
  }

  const uploadedDetailImage = formData.get("detailImageFile");
  const hasDetailFile = uploadedDetailImage instanceof File && uploadedDetailImage.size > 0;

  if (detailImageUrl && hasDetailFile) {
    redirect(`/admin/products/${productId}?error=invalid`);
  }

  if (!detailImageUrl && hasDetailFile) {
    if (!uploadedDetailImage.type.startsWith("image/")) {
      redirect(`/admin/products/${productId}?error=invalid`);
    }

    detailImageUrl = await uploadProductImageFile(uploadedDetailImage, productId, "detail");
  }

  if (!name || !brand || !category || Number.isNaN(priceRaw) || priceRaw < 0) {
    redirect(`/admin/products/${productId}?error=invalid`);
  }

  try {
    await updateAdminProduct(productId, {
      name,
      brand,
      category,
      subcategory,
      price: priceRaw,
      salePrice: salePrice !== null && !Number.isNaN(salePrice) ? salePrice : null,
      description,
      imageUrl,
      detailImageUrl,
      isVisible,
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "unknown";
    redirect(`/admin/products/${productId}?error=failed&reason=${encodeURIComponent(reason)}`);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${productId}`);
  redirect(`/admin/products/${productId}?saved=1`);
}

export default async function AdminProductDetailPage({ params, searchParams }: AdminProductDetailPageProps) {
  const { id } = await params;
  const resolvedSearchParams = await searchParams;

  const product = await getAdminProductById(id);

  if (!product) {
    notFound();
  }

  const isSaved = resolvedSearchParams.saved === "1";
  const hasError = resolvedSearchParams.error === "invalid" || resolvedSearchParams.error === "failed";
  const errorReason = resolvedSearchParams.reason ? decodeURIComponent(resolvedSearchParams.reason) : "";

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">상품 상세 / 수정</h2>
          <p className="mt-1 text-sm text-slate-500">상품 기본 정보를 수정할 수 있습니다.</p>
        </div>
        <Link href="/admin/products" className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100">
          목록으로
        </Link>
      </div>

      {isSaved ? <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">상품 정보가 저장되었습니다.</p> : null}
      {hasError ? (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          저장 중 오류가 발생했습니다. 입력값을 확인해주세요.
          {errorReason ? <span className="mt-1 block text-xs">상세 오류: {errorReason}</span> : null}
        </p>
      ) : null}

      <form action={updateProductAction.bind(null, product.id)} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="name" className="text-xs text-slate-500">
              상품명
            </label>
            <input
              id="name"
              name="name"
              defaultValue={product.name}
              className="h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-900 placeholder:text-slate-400"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="brand" className="text-xs text-slate-500">
              브랜드
            </label>
            <input
              id="brand"
              name="brand"
              defaultValue={product.brand}
              className="h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-900 placeholder:text-slate-400"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="category" className="text-xs text-slate-500">
              카테고리
            </label>
            <input
              id="category"
              name="category"
              defaultValue={product.category}
              className="h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-900 placeholder:text-slate-400"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="subcategory" className="text-xs text-slate-500">
              서브카테고리
            </label>
            <input
              id="subcategory"
              name="subcategory"
              defaultValue={product.subcategory ?? ""}
              className="h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-900 placeholder:text-slate-400"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="price" className="text-xs text-slate-500">
              가격
            </label>
            <input
              id="price"
              name="price"
              type="number"
              min={0}
              defaultValue={product.price}
              className="h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-900 placeholder:text-slate-400"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="salePrice" className="text-xs text-slate-500">
              세일가
            </label>
            <input
              id="salePrice"
              name="salePrice"
              type="number"
              min={0}
              defaultValue={product.salePrice ?? ""}
              className="h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-900 placeholder:text-slate-400"
            />
          </div>
          <div className="space-y-1 md:col-span-2">
            <label htmlFor="imageUrl" className="text-xs text-slate-500">
              대표 메인 썸네일 이미지 URL
            </label>
            <input
              id="imageUrl"
              name="imageUrl"
              defaultValue={product.imageUrl ?? ""}
              placeholder="https://..."
              className="h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-900 placeholder:text-slate-400"
            />
            <input type="hidden" name="currentImageUrl" value={product.imageUrl ?? ""} />
          </div>
          <div className="space-y-1 md:col-span-2">
            <label htmlFor="thumbnailImageFile" className="text-xs text-slate-500">
              대표 메인 썸네일 이미지 파일 첨부
            </label>
            <input
              id="thumbnailImageFile"
              name="thumbnailImageFile"
              type="file"
              accept="image/*"
              className="h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-900 file:mr-3 file:rounded file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white"
            />
            <p className="text-xs text-slate-500">메인 썸네일 이미지는 URL 또는 파일 첨부 중 하나만 입력해주세요.</p>
          </div>
          <div className="space-y-1 md:col-span-2">
            <label htmlFor="detailImageUrl" className="text-xs text-slate-500">
              상세설명 이미지 URL
            </label>
            <input
              id="detailImageUrl"
              name="detailImageUrl"
              placeholder="https://..."
              className="h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-900 placeholder:text-slate-400"
            />
          </div>
          <div className="space-y-1 md:col-span-2">
            <label htmlFor="detailImageFile" className="text-xs text-slate-500">
              상세설명 이미지 파일 첨부
            </label>
            <input
              id="detailImageFile"
              name="detailImageFile"
              type="file"
              accept="image/*"
              className="h-10 w-full rounded-md border border-slate-300 px-3 text-sm text-slate-900 file:mr-3 file:rounded file:border-0 file:bg-slate-900 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white"
            />
            <p className="text-xs text-slate-500">상세설명 이미지는 URL 또는 파일 첨부 중 하나만 입력해주세요.</p>
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="description" className="text-xs text-slate-500">
            설명
          </label>
          <textarea
            id="description"
            name="description"
            defaultValue={product.description ?? ""}
            rows={5}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="isVisible" className="text-xs text-slate-500">
            노출 여부
          </label>
          <select
            id="isVisible"
            name="isVisible"
            defaultValue={product.isVisible ? "true" : "false"}
            className="h-10 w-40 rounded-md border border-slate-300 px-3 text-sm text-slate-900"
          >
            <option value="true">노출중</option>
            <option value="false">숨김</option>
          </select>
        </div>

        <div className="flex items-center justify-between border-t border-slate-200 pt-4 text-xs text-slate-500">
          <span>생성일: {new Date(product.createdAt).toLocaleString("ko-KR")}</span>
          <button type="submit" className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-black">
            저장
          </button>
        </div>
      </form>
    </section>
  );
}
