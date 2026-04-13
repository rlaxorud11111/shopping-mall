import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import Header from "./components/layout/Header";
import ScrollToTopButton from "./components/layout/ScrollToTopButton";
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
  title: "OKKANE STYLE SHOP",
  description: "외주 수준 의류 쇼핑몰 프로젝트",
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
              <p className="text-base font-bold text-slate-900">고객센터 1588-0000</p>
              <p className="mt-1 text-slate-500">운영시간 평일 10:00 - 17:00 (점심 12:30 - 13:30)</p>
              <p className="mt-3 text-slate-600">배송/교환/반품 문의는 마이페이지 주문내역에서 접수 가능합니다.</p>
            </div>
            <div>
              <p className="font-semibold text-slate-900">OKKANE STYLE SHOP</p>
              <p className="mt-1 text-slate-500">대표: 홍길동 | 사업자등록번호: 123-45-67890</p>
              <p className="mt-1 text-slate-500">통신판매업신고: 제2026-서울강남-0000호</p>
              <p className="mt-1 text-slate-500">서울특별시 강남구 테헤란로 00길 00</p>
            </div>
          </div>
        </footer>

        <ScrollToTopButton />
      </body>
    </html>
  );
}
