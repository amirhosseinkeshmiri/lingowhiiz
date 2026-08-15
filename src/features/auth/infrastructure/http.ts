import "server-only";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { ValidationError } from "@/server/errors/app-error";
import { normalizeError, toPublicError } from "@/server/errors/normalize-error";
import { resolveRequestId } from "@/server/security/request-id";
import { assertSameOriginHeaders } from "@/server/security/same-origin";

export const privateHeaders = {
  "Cache-Control": "no-store, private",
  Pragma: "no-cache",
};
export function requestIdFor(request: NextRequest) {
  return resolveRequestId(request.headers.get("x-request-id"));
}
export function assertJsonRequest(request: NextRequest) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    throw new ValidationError("نوع محتوای درخواست معتبر نیست.");
  const length = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(length) && length > 2_048)
    throw new ValidationError("بدنه درخواست بیش از حد مجاز است.");
}
export function assertSameOrigin(request: NextRequest) {
  assertSameOriginHeaders(request.headers);
}
export function authErrorResponse(error: unknown, requestId: string) {
  const normalized = normalizeError(error);
  const headers = new Headers(privateHeaders);
  headers.set("x-request-id", requestId);
  if (
    "retryAfterSeconds" in normalized &&
    typeof normalized.retryAfterSeconds === "number"
  )
    headers.set("Retry-After", String(normalized.retryAfterSeconds));
  return NextResponse.json(toPublicError(normalized, requestId).error, {
    status: normalized.statusCode,
    headers,
  });
}
