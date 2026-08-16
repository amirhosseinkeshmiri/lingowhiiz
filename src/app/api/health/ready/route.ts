import { NextResponse } from "next/server";

import { getOperationalEnvironment } from "@/config/env";
import { getReadiness } from "@/server/health/health";
import { checkDatabaseConnection } from "@/server/database/connectivity";
import { createLogger } from "@/server/logging/logger";
import { resolveRequestId } from "@/server/security/request-id";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestId = resolveRequestId(request.headers.get("x-request-id"));
  const result = await getReadiness(
    getOperationalEnvironment(),
    checkDatabaseConnection,
  );
  if (result.statusCode === 503)
    createLogger().warn("database_readiness_failed", { requestId });
  return NextResponse.json(result.body, {
    status: result.statusCode,
    headers: { "cache-control": "no-store", "x-request-id": requestId },
  });
}
