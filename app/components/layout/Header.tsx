"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { megaMenuGroups } from "@/app/data/categories";
import { getSupabaseClient } from "@/lib/supabase";

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function CartIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
      <path d="M3 4h2l2.2 10.2a1 1 0 0 0 1 .8h8.8a1 1 0 0 0 1-.8L20 7H7" />
      <circle cx="10" cy="19" r="1.6" />
      <circle cx="17" cy="19" r="1.6" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  );
}

function LoginIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
      <path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4" />
      <path d="M10 12h9" />
      <path d="m13 9-3 3 3 3" />
      <path d="M4 4h7" />
      <path d="M4 20h7" />
    </svg>
  );
}

function CategoryIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

const primaryMenuItems = [
  { label: "1+1", href: "/products?category=oneplus", category: "oneplus" },
  { label: "베스트100", href: "/products?sort=best", sort: "best" },
  { label: "아우터", href: "/products?category=outerwear", category: "outerwear" },
  { label: "상의", href: "/products?category=tops", category: "tops" },
  { label: "하의", href: "/products?category=bottoms", category: "bottoms" },
  {
    label: "트레이닝",
    href: "/products?category=bottoms&subcategory=training-pants",
    category: "bottoms",
    subcategory: "training-pants",
  },
] as const;

export default function Header() {
  const [isMegaOpen, setIsMegaOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const syncAuthState = async () => {
      const { data } = await supabase.auth.getSession();
      setIsLoggedIn(Boolean(data.session));
    };

    syncAuthState();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsLoggedIn(Boolean(session));
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const isPrimaryActive = (item: (typeof primaryMenuItems)[number]) => {
    if (pathname !== "/products") return false;

    const categoryMatched = "category" in item ? searchParams.get("category") === item.category : true;
    const subcategoryMatched = "subcategory" in item ? searchParams.get("subcategory") === item.subcategory : true;
    const sortMatched = "sort" in item ? searchParams.get("sort") === item.sort : true;

    return categoryMatched && subcategoryMatched && sortMatched;
  };

  const handleMyPageClick = () => {
    router.push(isLoggedIn ? "/mypage" : "/login");
  };

  return (
    <header className="sticky top-0 z-[70] border-b border-slate-200 bg-white shadow-sm" onMouseLeave={() => setIsMegaOpen(false)}>
      {isScrolled ? (
        <div className="flex w-full items-center justify-between gap-4 px-4 py-3">
          <div className="flex min-w-0 items-center gap-4">
            <Link href="/" className="whitespace-nowrap text-xl font-extrabold tracking-wide text-slate-900">
              OKKANE STYLE SHOP
            </Link>

            <button
              type="button"
              aria-label={isMegaOpen ? "카테고리 메뉴 닫기" : "카테고리 메뉴 열기"}
              onClick={() => setIsMegaOpen((prev) => !prev)}
              className="cursor-pointer rounded-md p-1 transition hover:bg-slate-100 hover:text-slate-900 lg:hidden"
            >
              {isMegaOpen ? <CloseIcon /> : <CategoryIcon />}
            </button>

            <div className="hidden items-center gap-4 text-sm font-semibold text-slate-700 lg:flex">
              <button
                type="button"
                aria-label={isMegaOpen ? "카테고리 메뉴 닫기" : "카테고리 메뉴 열기"}
                onClick={() => setIsMegaOpen((prev) => !prev)}
                className="cursor-pointer rounded-md p-1 transition hover:bg-slate-100 hover:text-slate-900"
              >
                {isMegaOpen ? <CloseIcon /> : <CategoryIcon />}
              </button>

              {primaryMenuItems.map((item) => (
                <Link
                  key={`scrolled-${item.label}`}
                  href={item.href}
                  className={`whitespace-nowrap transition-colors hover:text-slate-900 ${
                    isPrimaryActive(item) ? "font-semibold text-slate-900" : "text-slate-700"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

            <div className="flex items-center gap-2 text-slate-700">
            <button
              type="button"
              aria-label="검색"
              className="cursor-pointer rounded-full p-2 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <SearchIcon />
            </button>
            <Link href="/cart" aria-label="장바구니" className="rounded-full p-2 transition hover:bg-slate-100 hover:text-slate-900">
              <CartIcon />
            </Link>
            <button
              type="button"
              aria-label={isLoggedIn ? "마이페이지" : "로그인"}
              onClick={handleMyPageClick}
              className="rounded-full p-2 transition hover:bg-slate-100 hover:text-slate-900"
            >
              {isLoggedIn ? <UserIcon /> : <LoginIcon />}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex w-full items-center justify-between pl-10 pr-4 py-5">
            <Link href="/" className="text-2xl font-extrabold tracking-wide text-slate-900">
              OKKANE STYLE SHOP
            </Link>

            <div className="flex items-center gap-4 text-slate-700">
              <button
                type="button"
                aria-label="검색"
                className="cursor-pointer rounded-full p-2 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <SearchIcon />
              </button>
              <Link href="/cart" aria-label="장바구니" className="rounded-full p-2 transition hover:bg-slate-100 hover:text-slate-900">
                <CartIcon />
              </Link>
              <button
                type="button"
                aria-label={isLoggedIn ? "마이페이지" : "로그인"}
                onClick={handleMyPageClick}
                className="rounded-full p-2 transition hover:bg-slate-100 hover:text-slate-900"
              >
                {isLoggedIn ? <UserIcon /> : <LoginIcon />}
              </button>

            </div>
          </div>

          <div className="border-t border-slate-200">
            <div className="flex w-full items-center gap-6 overflow-x-auto px-4 py-3 text-sm font-semibold text-slate-700">
              <button
                type="button"
                aria-label={isMegaOpen ? "카테고리 메뉴 닫기" : "카테고리 메뉴 열기"}
                onClick={() => setIsMegaOpen((prev) => !prev)}
                className="cursor-pointer rounded-md p-1 transition hover:bg-slate-100 hover:text-slate-900"
              >
                {isMegaOpen ? <CloseIcon /> : <CategoryIcon />}
              </button>

              {primaryMenuItems.map((item) => (
                <Link
                  key={`default-${item.label}`}
                  href={item.href}
                  className={`whitespace-nowrap transition-colors hover:text-slate-900 ${
                    isPrimaryActive(item) ? "font-semibold text-slate-900" : "text-slate-700"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </>
      )}

      <div
        className={`absolute left-0 top-full z-[80] w-full bg-white shadow-xl transition duration-200 ${
          isMegaOpen ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0"
        }`}
      >
        <div className="mx-auto grid w-full max-w-6xl grid-cols-2 gap-8 px-4 py-8 md:grid-cols-3 xl:grid-cols-6">
          {megaMenuGroups.map((group) => (
            <div key={group.title} className="space-y-3">
              <p className="text-base font-bold text-slate-900">{group.title}</p>
              <ul className="space-y-2 text-sm text-slate-600">
                {group.items.map((item) => (
                  <li key={`${group.title}-${item.slug}`}>
                    <Link
                      href={`/products?category=${group.slug}&subcategory=${item.slug}`}
                      onClick={() => setIsMegaOpen(false)}
                      className="inline-block transition-colors hover:text-slate-900"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </header>
  );
}
