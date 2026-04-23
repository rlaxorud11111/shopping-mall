import Link from "next/link";
import type { AdminMemberListItem } from "@/lib/admin";

type AdminMemberTableProps = {
  members: AdminMemberListItem[];
  onChangeRole: (memberId: string, formData: FormData) => Promise<void>;
  onForceDelete: (memberId: string, formData: FormData) => Promise<void>;
};

const numberFormatter = new Intl.NumberFormat("ko-KR");

function toDateOnly(value: string | null) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("ko-KR");
}

export default function AdminMemberTable({ members, onChangeRole, onForceDelete }: AdminMemberTableProps) {
  if (members.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center">
        <p className="text-sm text-slate-500">조건에 맞는 회원이 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full min-w-[1080px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left text-slate-500">
            <th className="px-3 py-3 font-medium">회원</th>
            <th className="px-3 py-3 font-medium">권한</th>
            <th className="px-3 py-3 text-right font-medium">주문 건수</th>
            <th className="px-3 py-3 text-right font-medium">누적 주문액</th>
            <th className="px-3 py-3 text-right font-medium">최근 주문일</th>
            <th className="px-3 py-3 text-right font-medium">가입일</th>
            <th className="px-3 py-3 text-center font-medium">주문 보기</th>
            <th className="px-3 py-3 text-center font-medium">강제 탈퇴</th>
          </tr>
        </thead>
        <tbody>
          {members.map((member) => (
            <tr key={member.id} className="border-b border-slate-100 text-slate-700 last:border-b-0">
              <td className="px-3 py-3">
                <p className="font-medium text-slate-900">{member.displayName}</p>
                <p className="text-xs text-slate-500">{member.email}</p>
              </td>
              <td className="px-3 py-3">
                <form action={onChangeRole.bind(null, member.id)} className="inline-flex items-center gap-1.5">
                  <select
                    name="role"
                    defaultValue={member.role}
                    className="h-8 rounded-md border border-slate-300 px-2 text-xs text-slate-700 outline-none focus:border-slate-500"
                  >
                    <option value="user">user</option>
                    <option value="seller">seller</option>
                    <option value="admin">admin</option>
                  </select>
                  <button type="submit" className="h-8 rounded-md border border-slate-300 px-2 text-xs text-slate-700 hover:bg-slate-100">
                    변경
                  </button>
                </form>
              </td>
              <td className="px-3 py-3 text-right">{numberFormatter.format(member.totalOrders)}건</td>
              <td className="px-3 py-3 text-right font-medium text-slate-900">₩{numberFormatter.format(member.totalOrderAmount)}</td>
              <td className="px-3 py-3 text-right text-xs text-slate-500">{toDateOnly(member.recentOrderAt)}</td>
              <td className="px-3 py-3 text-right text-xs text-slate-500">{toDateOnly(member.createdAt)}</td>
              <td className="px-3 py-3 text-center">
                <Link href={`/admin/members/${member.id}`} className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50">
                  주문 보기
                </Link>
              </td>
              <td className="px-3 py-3 text-center">
                <form action={onForceDelete.bind(null, member.id)}>
                  <button
                    type="submit"
                    className="h-8 rounded-md border border-rose-300 px-2 text-xs text-rose-700 hover:bg-rose-50"
                    disabled={member.role === "admin"}
                    title={member.role === "admin" ? "admin 계정은 여기서 탈퇴할 수 없습니다." : "회원 강제 탈퇴"}
                  >
                    강제 탈퇴
                  </button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
