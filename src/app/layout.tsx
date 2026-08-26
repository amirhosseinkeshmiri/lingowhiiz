import type { Metadata, Viewport } from "next";
import { Vazirmatn } from "next/font/google";

import { fa } from "@/i18n/fa/common";
import { officialBrand } from "@/config/brand";

import "./globals.css";

const vazirmatn = Vazirmatn({
  weight: "variable",
  subsets: ["arabic", "latin"],
  display: "swap",
  variable: "--font-vazirmatn",
  preload: true,
});

export const metadata: Metadata = {
  title: {
    default: fa.metadata.title,
    template: `%s | ${officialBrand.englishName}`,
  },
  description: fa.metadata.description,
  applicationName: officialBrand.englishName,
  openGraph: {
    siteName: officialBrand.englishName,
    title: fa.metadata.title,
    description: fa.metadata.description,
    locale: "fa_IR",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: officialBrand.englishName,
    description: officialBrand.englishDescription,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable}>
      <body>
        <nav aria-label="دسترسی سریع">
          <a className="skip-link" href="#main-content">
            {fa.shell.skipToContent}
          </a>
        </nav>
        {children}
      </body>
    </html>
  );
}
