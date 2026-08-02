import type { Metadata, Viewport } from "next";

import { fa } from "@/i18n/fa/common";

import "./globals.css";

export const metadata: Metadata = {
  title: fa.metadata.title,
  description: fa.metadata.description,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl">
      <body>
        <a className="skip-link" href="#main-content">
          {fa.shell.skipToContent}
        </a>
        {children}
      </body>
    </html>
  );
}
