"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ADMIN_MENUS = [
  { label: "대시보드", href: "/admin" },
  { label: "상품 관리", href: "/admin/products" },
  { label: "재고 관리", href: "/admin/inventory" },
  { label: "주문 관리", href: "/admin/orders" },
  { label: "회원 관리", href: "/admin/members" },
  { label: "리뷰 관리", href: "/admin/reviews" },
  { label: "배너/메인 관리", href: "/admin/banners" },
] as const;

function isActiveMenu(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  return pathname.startsWith(href);
}

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-full border-b border-slate-200 bg-white md:min-h-screen md:w-64 md:border-b-0 md:border-r">
      <div className="px-4 py-5 md:px-5">
        <h2 className="text-sm font-bold tracking-[0.08em] text-slate-900">ADMIN MENU</h2>
      </div>
      <nav className="px-3 pb-4 md:px-4">
        <ul suppressHydrationWarning className="flex gap-2 overflow-x-auto md:block md:space-y-1">
          {ADMIN_MENUS.map((menu) => {
            const active = isActiveMenu(pathname, menu.href);

            return (
              <li key={menu.href} className="shrink-0 md:shrink">
                <Link
                  href={menu.href}
                  suppressHydrationWarning
                  className={`block rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                    active ? "border-slate-300 bg-slate-100 text-slate-900" : "border-slate-200 bg-white text-slate-900 hover:bg-slate-50"
                  }`}
                >
                  {menu.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
