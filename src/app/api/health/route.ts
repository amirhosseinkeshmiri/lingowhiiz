import { NextResponse } from "next/server";

import { getOperationalEnvironment } from "@/config/env";
import { getLiveness } from "@/server/health/health";
import { resolveRequestId } from "@/server/security/request-id";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const requestId = resolveRequestId(request.headers.get("x-request-id"));
  return NextResponse.json(getLiveness(getOperationalEnvironment()), {
    headers: { "cache-control": "no-store", "x-request-id": requestId },
  });
}
