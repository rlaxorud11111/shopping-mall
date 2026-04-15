import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import AdminBannerManager from "@/app/components/admin/AdminBannerManager";
import { requireAdmin } from "@/lib/auth-admin";
import { deleteAdminHomeBanner, getAdminHomeBanners, saveAdminHomeBanner, updateAdminHomeBannerActive } from "@/lib/admin";
import { createServerSupabaseClient } from "@/lib/supabase-server";

type AdminBannersPageProps = {
  searchParams: Promise<{
    saved?: string;
    error?: string;
    edit?: string;
  }>;
};

function getSavedMessage(saved?: string) {
  if (saved === "created") return "배너가 등록되었습니다.";
  if (saved === "updated") return "배너가 수정되었습니다.";
  if (saved === "deleted") return "배너가 삭제되었습니다.";
  if (saved === "toggled") return "배너 노출 상태가 변경되었습니다.";
  return "";
}

function getErrorMessage(error?: string) {
  if (error === "invalid-title") return "제목은 최소 1자 이상 입력해주세요.";
  if (error === "invalid-image-url") return "이미지 URL을 입력하거나 이미지 파일을 업로드해주세요.";
  if (error === "invalid-link-url") return "링크는 /경로 또는 https:// 형식만 허용됩니다.";
  if (error === "invalid-sort-order") return "순서는 숫자로 입력해주세요.";
  if (error === "invalid-id") return "유효한 배너 ID가 아닙니다.";
  if (error === "delete-failed") return "배너 삭제에 실패했습니다.";
  if (error === "toggle-failed") return "배너 노출 상태 변경에 실패했습니다.";
  if (error === "upload-failed") return "이미지 업로드에 실패했습니다.";
  return error ? "작업 중 오류가 발생했습니다." : "";
}

async function uploadBannerImage(imageFile: File) {
  if (imageFile.size <= 0) return null;

  if (!imageFile.type.startsWith("image/")) {
    throw new Error("upload-failed");
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    throw new Error("upload-failed");
  }

  const extension = imageFile.name.includes(".") ? imageFile.name.split(".").pop()?.toLowerCase() : "jpg";
  const safeExtension = extension && extension.length <= 5 ? extension : "jpg";
  const filename = `banner-images/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${safeExtension}`;

  const bytes = new Uint8Array(await imageFile.arrayBuffer());

  const { error: uploadError } = await supabase.storage.from("product-images").upload(filename, bytes, {
    upsert: true,
    contentType: imageFile.type || "image/jpeg",
  });

  if (uploadError) {
    throw new Error("upload-failed");
  }

  const { data } = supabase.storage.from("product-images").getPublicUrl(filename);
  return data.publicUrl ?? null;
}

async function saveBannerAction(formData: FormData) {
  "use server";

  const id = String(formData.get("id") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const subtitle = String(formData.get("subtitle") ?? "").trim();
  let imageUrl = String(formData.get("imageUrl") ?? "").trim();
  const linkUrl = String(formData.get("linkUrl") ?? "").trim();
  const sortOrderRaw = String(formData.get("sortOrder") ?? "0").trim();
  const isActive = formData.get("isActive") === "1";
  const imageFile = formData.get("imageFile");

  const sortOrder = Number(sortOrderRaw);
  if (!Number.isFinite(sortOrder)) {
    redirect(`/admin/banners?error=invalid-sort-order${id ? `&edit=${id}` : ""}`);
  }

  try {
    if (imageFile instanceof File && imageFile.size > 0) {
      const uploadedUrl = await uploadBannerImage(imageFile);
      if (uploadedUrl) {
        imageUrl = uploadedUrl;
      }
    }

    await saveAdminHomeBanner({
      id: id || undefined,
      title,
      subtitle,
      imageUrl,
      linkUrl,
      sortOrder,
      isActive,
    });
  } catch (error) {
    const code = error instanceof Error ? error.message : "save-failed";
    redirect(`/admin/banners?error=${encodeURIComponent(code)}${id ? `&edit=${id}` : ""}`);
  }

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/banners");
  redirect(`/admin/banners?saved=${id ? "updated" : "created"}`);
}

async function deleteBannerAction(formData: FormData) {
  "use server";

  const id = String(formData.get("id") ?? "").trim();
  if (!id) {
    redirect("/admin/banners?error=invalid-id");
  }

  try {
    await deleteAdminHomeBanner(id);
  } catch {
    redirect("/admin/banners?error=delete-failed");
  }

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/banners");
  redirect("/admin/banners?saved=deleted");
}

async function toggleBannerActiveAction(formData: FormData) {
  "use server";

  const id = String(formData.get("id") ?? "").trim();
  const isActive = String(formData.get("isActive") ?? "") === "1";

  if (!id) {
    redirect("/admin/banners?error=invalid-id");
  }

  try {
    await updateAdminHomeBannerActive(id, isActive);
  } catch {
    redirect("/admin/banners?error=toggle-failed");
  }

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/banners");
  redirect("/admin/banners?saved=toggled");
}

export default async function AdminBannersPage({ searchParams }: AdminBannersPageProps) {
  await requireAdmin();

  const query = await searchParams;
  const banners = await getAdminHomeBanners();

  return (
    <AdminBannerManager
      banners={banners}
      initialEditId={query.edit}
      initialSavedMessage={getSavedMessage(query.saved)}
      initialErrorMessage={getErrorMessage(query.error)}
      onSave={saveBannerAction}
      onDelete={deleteBannerAction}
      onToggleActive={toggleBannerActiveAction}
    />
  );
}
