import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/auth-admin";
import AdminSidebar from "@/app/components/admin/AdminSidebar";
import AdminHeader from "@/app/components/admin/AdminHeader";

type AdminLayoutProps = {
  children: ReactNode;
};

export default async function AdminLayout({ children }: AdminLayoutProps) {
  const { user } = await requireAdmin();

  return (
    <div className="min-h-screen bg-white">
      <div className="md:flex">
        <AdminSidebar />

        <div className="min-w-0 flex-1">
          <AdminHeader adminEmail={user.email ?? "admin"} />
          <main className="mx-auto w-full max-w-[1760px] p-4 md:p-6 lg:px-6 xl:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}