import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { getPublicEnvironment } from "@/config/env";

export function proxy(_request: NextRequest) {
  void _request;
  if (getPublicEnvironment().publicBranchesEnabled) return NextResponse.next();

  return new NextResponse(
    '<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>صفحه پیدا نشد</title></head><body><main><h1>صفحه پیدا نشد</h1><p>نشانی واردشده در دسترس نیست.</p><a href="/">بازگشت به صفحهٔ اصلی</a></main></body></html>',
    {
      status: 404,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}

export const config = {
  matcher: "/branches/:path*",
};
