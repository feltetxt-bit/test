import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { NavLinks, NavList } from "@/components/client";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Mein CRM",
  description: "Kontakte, Unternehmen und Aufgaben",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full font-sans">
        <aside className="sticky top-0 flex h-screen w-56 shrink-0 flex-col gap-6 bg-slate-900 px-3 py-5">
          <div className="flex items-center gap-2 px-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-600 font-bold text-white">C</span>
            <span className="text-lg font-semibold text-white">Mein CRM</span>
          </div>
          <Suspense fallback={<NavList />}>
            <NavLinks />
          </Suspense>
        </aside>
        <main className="min-w-0 flex-1 px-8 py-8">{children}</main>
      </body>
    </html>
  );
}
