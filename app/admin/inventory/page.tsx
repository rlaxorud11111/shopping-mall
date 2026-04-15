import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import AdminInventoryTable from "@/app/components/admin/AdminInventoryTable";
import { deleteAdminProductOptionStock, getAdminInventoryItems, saveAdminProductOptionStock, saveAdminProductStock } from "@/lib/admin";

type AdminInventoryPageProps = {
  searchParams: Promise<{
    q?: string;
    soldOut?: string;
    lowStock?: string;
    optionsOnly?: string;
    saved?: string;
    error?: string;
  }>;
};

function buildInventoryQueryString(q: string, soldOut: string, lowStock: string, optionsOnly: string) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (soldOut && soldOut !== "all") params.set("soldOut", soldOut);
  if (lowStock === "1") params.set("lowStock", "1");
  if (optionsOnly === "1") params.set("optionsOnly", "1");
  return params.toString();
}

function getErrorMessage(error?: string) {
  if (!error) return "";
  if (error === "invalid") return "입력값을 확인해주세요. (음수/소수/빈 값 불가)";
  if (error === "invalid-option") return "옵션명을 입력해주세요.";
  if (error === "duplicated-option") return "동일한 옵션명이 이미 존재합니다.";
  if (error === "invalid-quantity") return "재고 수량은 0 이상의 정수(최대 999999)만 입력 가능합니다.";
  if (error === "save-failed") return "재고 저장에 실패했습니다.";
  if (error === "delete-failed") return "옵션 삭제에 실패했습니다.";
  return "요청 처리 중 오류가 발생했습니다.";
}

async function saveProductStockAction(q: string, soldOut: string, lowStock: string, optionsOnly: string, formData: FormData) {
  "use server";

  const productId = String(formData.get("productId") ?? "").trim();
  const stockQuantity = Number(formData.get("stockQuantity") ?? 0);
  const isSoldOut = formData.get("isSoldOut") === "1";

  const base = buildInventoryQueryString(q, soldOut, lowStock, optionsOnly);

  if (!productId || !Number.isFinite(stockQuantity)) {
    redirect(`/admin/inventory?${base ? `${base}&` : ""}error=invalid`);
  }

  try {
    await saveAdminProductStock(productId, stockQuantity, isSoldOut);
  } catch (error) {
    const code = error instanceof Error ? error.message : "save-failed";
    redirect(`/admin/inventory?${base ? `${base}&` : ""}error=${encodeURIComponent(code)}`);
  }

  revalidatePath("/admin/inventory");
  redirect(`/admin/inventory?${base ? `${base}&` : ""}saved=1`);
}

async function saveOptionStockAction(q: string, soldOut: string, lowStock: string, optionsOnly: string, formData: FormData) {
  "use server";

  const productId = String(formData.get("productId") ?? "").trim();
  const optionValue = String(formData.get("optionValue") ?? "").trim();
  const stockQuantity = Number(formData.get("stockQuantity") ?? 0);
  const isSoldOut = formData.get("isSoldOut") === "1";
  const originOptionValue = String(formData.get("originOptionValue") ?? "").trim();

  const base = buildInventoryQueryString(q, soldOut, lowStock, optionsOnly);

  if (!productId || !optionValue || !Number.isFinite(stockQuantity)) {
    redirect(`/admin/inventory?${base ? `${base}&` : ""}error=invalid`);
  }

  try {
    await saveAdminProductOptionStock(productId, optionValue, stockQuantity, isSoldOut, originOptionValue || undefined);
  } catch (error) {
    const code = error instanceof Error ? error.message : "save-failed";
    redirect(`/admin/inventory?${base ? `${base}&` : ""}error=${encodeURIComponent(code)}`);
  }

  revalidatePath("/admin/inventory");
  redirect(`/admin/inventory?${base ? `${base}&` : ""}saved=1`);
}

async function deleteOptionStockAction(q: string, soldOut: string, lowStock: string, optionsOnly: string, formData: FormData) {
  "use server";

  const productId = String(formData.get("productId") ?? "").trim();
  const optionValue = String(formData.get("optionValue") ?? "").trim();

  const base = buildInventoryQueryString(q, soldOut, lowStock, optionsOnly);

  if (!productId || !optionValue) {
    redirect(`/admin/inventory?${base ? `${base}&` : ""}error=invalid`);
  }

  try {
    await deleteAdminProductOptionStock(productId, optionValue);
  } catch {
    redirect(`/admin/inventory?${base ? `${base}&` : ""}error=delete-failed`);
  }

  revalidatePath("/admin/inventory");
  redirect(`/admin/inventory?${base ? `${base}&` : ""}saved=1`);
}

export default async function AdminInventoryPage({ searchParams }: AdminInventoryPageProps) {
  const params = await searchParams;

  const q = params.q?.trim() ?? "";
  const soldOut = params.soldOut?.trim() || "all";
  const lowStock = params.lowStock === "1" ? "1" : "0";
  const optionsOnly = params.optionsOnly === "1" ? "1" : "0";

  const items = await getAdminInventoryItems({ q, soldOut, lowStock, optionsOnly });

  const onSaveProductStock = saveProductStockAction.bind(null, q, soldOut, lowStock, optionsOnly);
  const onSaveOptionStock = saveOptionStockAction.bind(null, q, soldOut, lowStock, optionsOnly);
  const onDeleteOptionStock = deleteOptionStockAction.bind(null, q, soldOut, lowStock, optionsOnly);

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900">재고 관리</h2>
        <p className="mt-1 text-sm text-slate-500">재고 수량 관리, 품절 처리, 옵션별 재고를 관리합니다.</p>
      </div>

      {params.saved === "1" ? <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">재고가 저장되었습니다.</p> : null}
      {params.error ? <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{getErrorMessage(params.error)}</p> : null}

      <form className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-[1fr_180px_160px_160px_auto] md:items-end">
        <div className="space-y-1">
          <label htmlFor="q" className="text-xs text-slate-500">
            상품 검색
          </label>
          <input id="q" name="q" defaultValue={q} placeholder="상품명을 입력하세요" className="h-11 rounded-xl border border-slate-200 px-3 text-sm" />
        </div>

        <div className="space-y-1">
          <label htmlFor="soldOut" className="text-xs text-slate-500">
            품절 상태
          </label>
          <select id="soldOut" name="soldOut" defaultValue={soldOut} className="h-11 rounded-xl border border-slate-200 px-3 text-sm">
            <option value="all">전체</option>
            <option value="onsale">판매중</option>
            <option value="soldout">품절</option>
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="lowStock" className="text-xs text-slate-500">
            재고 부족
          </label>
          <select id="lowStock" name="lowStock" defaultValue={lowStock} className="h-11 rounded-xl border border-slate-200 px-3 text-sm">
            <option value="0">전체</option>
            <option value="1">5개 이하만</option>
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="optionsOnly" className="text-xs text-slate-500">
            옵션 상품
          </label>
          <select id="optionsOnly" name="optionsOnly" defaultValue={optionsOnly} className="h-11 rounded-xl border border-slate-200 px-3 text-sm">
            <option value="0">전체</option>
            <option value="1">옵션 상품만</option>
          </select>
        </div>

        <button type="submit" className="h-11 rounded-xl bg-slate-950 px-4 text-sm font-medium text-white hover:bg-slate-900">
          적용
        </button>
      </form>

      <AdminInventoryTable
        items={items}
        onSaveProductStock={onSaveProductStock}
        onSaveOptionStock={onSaveOptionStock}
        onDeleteOptionStock={onDeleteOptionStock}
      />
    </section>
  );
}
