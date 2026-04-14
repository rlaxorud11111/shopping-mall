import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import Header from "./components/layout/Header";
import ScrollToTopButton from "./components/layout/ScrollToTopButton";
import { COMPANY_INFO } from "@/lib/sitePolicy";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "Mozae",
    template: "%s | Mozae",
  },
  description: "Mozae 온라인 스토어 - 트렌디한 남성 패션 셀렉션",
  applicationName: "Mozae",
  keywords: ["Mozae", "남성의류", "패션", "온라인 스토어"],
  openGraph: {
    title: "Mozae",
    description: "Mozae 온라인 스토어 - 트렌디한 남성 패션 셀렉션",
    siteName: "Mozae",
    locale: "ko_KR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Mozae",
    description: "Mozae 온라인 스토어 - 트렌디한 남성 패션 셀렉션",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#f7f7f5] text-slate-900">
        <Suspense fallback={<div className="h-[72px] border-b border-slate-200 bg-white" />}>
          <Header />
        </Suspense>

        <main className="page-container">{children}</main>

        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto grid w-full max-w-6xl gap-6 px-6 py-10 text-sm text-slate-700 md:grid-cols-2">
            <div>
              <p className="text-base font-bold text-slate-900">고객센터 {COMPANY_INFO.csPhone}</p>
              <p className="mt-1 text-slate-500">운영시간 {COMPANY_INFO.csHours}</p>
              <p className="mt-3 text-slate-600">배송/교환/반품 문의는 마이페이지 주문내역에서 접수 가능합니다.</p>
            </div>
            <div>
              <p className="font-semibold text-slate-900">{COMPANY_INFO.name}</p>
              <p className="mt-1 text-slate-500">대표: {COMPANY_INFO.ceo} | 사업자등록번호: {COMPANY_INFO.businessNumber}</p>
              <p className="mt-1 text-slate-500">통신판매업신고: {COMPANY_INFO.ecommerceNumber}</p>
              <p className="mt-1 text-slate-500">{COMPANY_INFO.address}</p>
            </div>
          </div>
        </footer>

        <ScrollToTopButton />
      </body>
    </html>
  );
}

