import "server-only";

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { requireApiUser } from "@/features/auth/application/session";
import {
  assertJsonRequest,
  assertSameOrigin,
  authErrorResponse,
  privateHeaders,
  requestIdFor,
} from "@/features/auth/infrastructure/http";
import { rateLimiter } from "@/features/auth/infrastructure/rate-limit";

export async function placementApi(
  request: NextRequest,
  operation: string,
  mutation: boolean,
  work: (context: { userId: string; requestId: string }) => Promise<unknown>,
) {
  const requestId = requestIdFor(request);
  try {
    if (mutation) {
      assertSameOrigin(request);
      if (
        request.headers.get("content-type") ||
        Number(request.headers.get("content-length") ?? 0) > 0
      )
        assertJsonRequest(request);
    }
    const session = await requireApiUser();
    await rateLimiter.consume(
      `placement:${operation}:user:${session.user.id}`,
      operation === "answer" ? 180 : operation === "read" ? 240 : 20,
      60,
    );
    const data = await work({ userId: session.user.id, requestId });
    const headers = new Headers(privateHeaders);
    headers.set("x-request-id", requestId);
    return NextResponse.json(data, { headers });
  } catch (error) {
    return authErrorResponse(error, requestId);
  }
}
