import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requestOtp } from "@/features/auth/application/service";
import { resolveClientIdentity } from "@/features/auth/infrastructure/client-network";
import {
  assertJsonRequest,
  authErrorResponse,
  privateHeaders,
  requestIdFor,
} from "@/features/auth/infrastructure/http";
import { getEnvironment } from "@/config/env";

const schema = z.object({ phoneNumber: z.string().min(1).max(32) }).strict();
export async function POST(request: NextRequest) {
  const requestId = requestIdFor(request);
  try {
    assertJsonRequest(request);
    const input = schema.parse(await request.json());
    const result = await requestOtp({
      ...input,
      networkIdentity: resolveClientIdentity(request, getEnvironment()),
      requestId,
    });
    return NextResponse.json(
      { ok: true, requestId, ...result },
      { headers: { ...privateHeaders, "x-request-id": requestId } },
    );
  } catch (error) {
    return authErrorResponse(error, requestId);
  }
}
