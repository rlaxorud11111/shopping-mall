import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import AdminMemberTable from "@/app/components/admin/AdminMemberTable";
import { forceDeleteAdminMember, getAdminMembers, updateAdminMemberRole } from "@/lib/admin";

type AdminMembersPageProps = {
  searchParams: Promise<{
    q?: string;
    role?: string;
    sort?: string;
    saved?: string;
    error?: string;
  }>;
};

async function updateMemberRoleAction(q: string, roleFilter: string, sort: string, memberId: string, formData: FormData) {
  "use server";

  const role = String(formData.get("role") ?? "").trim();
  const query = new URLSearchParams();

  if (q) query.set("q", q);
  if (roleFilter && roleFilter !== "all") query.set("role", roleFilter);
  if (sort && sort !== "newest") query.set("sort", sort);

  if (role !== "admin" && role !== "seller" && role !== "user") {
    query.set("error", "invalid-role");
    redirect(`/admin/members${query.toString() ? `?${query.toString()}` : ""}`);
  }

  try {
    await updateAdminMemberRole(memberId, role);
  } catch {
    query.set("error", "role-failed");
    redirect(`/admin/members${query.toString() ? `?${query.toString()}` : ""}`);
  }

  query.set("saved", "1");

  revalidatePath("/admin");
  revalidatePath("/admin/members");
  revalidatePath(`/admin/members/${memberId}`);
  redirect(`/admin/members${query.toString() ? `?${query.toString()}` : ""}`);
}

async function forceDeleteMemberAction(q: string, roleFilter: string, sort: string, memberId: string, formData: FormData) {
  "use server";

  void formData;

  const query = new URLSearchParams();

  if (q) query.set("q", q);
  if (roleFilter && roleFilter !== "all") query.set("role", roleFilter);
  if (sort && sort !== "newest") query.set("sort", sort);

  try {
    await forceDeleteAdminMember(memberId);
  } catch {
    query.set("error", "delete-failed");
    redirect(`/admin/members${query.toString() ? `?${query.toString()}` : ""}`);
  }

  query.set("saved", "1");

  revalidatePath("/admin");
  revalidatePath("/admin/members");
  redirect(`/admin/members${query.toString() ? `?${query.toString()}` : ""}`);
}

export default async function AdminMembersPage({ searchParams }: AdminMembersPageProps) {
  const resolvedSearchParams = await searchParams;

  const q = resolvedSearchParams.q?.trim() ?? "";
  const role = resolvedSearchParams.role?.trim() || "all";
  const sort = resolvedSearchParams.sort?.trim() || "newest";

  const isSaved = resolvedSearchParams.saved === "1";
  const hasError =
    resolvedSearchParams.error === "invalid-role" || resolvedSearchParams.error === "role-failed" || resolvedSearchParams.error === "delete-failed";

  const members = await getAdminMembers({ q, role, sort });
  const onChangeRole = updateMemberRoleAction.bind(null, q, role, sort);
  const onForceDelete = forceDeleteMemberAction.bind(null, q, role, sort);

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900">회원 관리</h2>
        <p className="mt-1 text-sm text-slate-500">회원 목록 조회, 주문 내역 조회, 강제 탈퇴, 권한 변경(admin/seller/user)을 수행합니다.</p>
      </div>

      {isSaved ? <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">회원 정보가 반영되었습니다.</p> : null}
      {hasError ? <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">요청 처리 중 오류가 발생했습니다.</p> : null}

      <form className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 md:grid-cols-[1fr_180px_180px_auto] md:items-end">
        <div className="space-y-1">
          <label htmlFor="q" className="text-xs text-slate-500">
            회원 검색
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="이메일 또는 이름"
            className="h-12 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-900"
          />
        </div>

        <div className="space-y-1">
          <label htmlFor="role" className="text-xs text-slate-500">
            권한
          </label>
          <select
            id="role"
            name="role"
            defaultValue={role}
            className="h-12 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-900"
          >
            <option value="all">전체</option>
            <option value="admin">admin</option>
            <option value="seller">seller</option>
            <option value="user">user</option>
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="sort" className="text-xs text-slate-500">
            정렬
          </label>
          <select
            id="sort"
            name="sort"
            defaultValue={sort}
            className="h-12 w-full rounded-xl border border-slate-200 px-3 text-sm text-slate-700 outline-none focus:border-slate-900"
          >
            <option value="newest">가입 최신순</option>
            <option value="oldest">가입 오래된순</option>
            <option value="orders-desc">주문건수 높은순</option>
            <option value="orders-asc">주문건수 낮은순</option>
            <option value="email-asc">이메일순</option>
          </select>
        </div>

        <button type="submit" className="h-12 rounded-xl bg-slate-950 px-4 text-sm font-medium text-white hover:bg-slate-900">
          적용
        </button>
      </form>

      <AdminMemberTable members={members} onChangeRole={onChangeRole} onForceDelete={onForceDelete} />
    </section>
  );
}
