import type { Metadata } from "next";
import localFont from "next/font/local";
import { Suspense } from "react";
import { getSeasonalTheme } from "@/lib/seasonal";
import { SeasonalOverlay } from "@/components/seasonal-overlay";
import "./globals.css";

const inter = localFont({
  src: [
    {
      path: "../../public/fonts/InterVariable.woff2",
      style: "normal",
    },
  ],
  variable: "--font-inter-var",
  fallback: [
    "Inter",
    "-apple-system",
    "BlinkMacSystemFont",
    "Segoe UI",
    "Roboto",
    "Helvetica Neue",
    "Arial",
    "sans-serif",
  ],
});

export const metadata: Metadata = {
  title: "论文汇报管理系统",
  description: "论文汇报管理系统",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <Suspense>
          <SeasonalOverlay theme={getSeasonalTheme()} />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
