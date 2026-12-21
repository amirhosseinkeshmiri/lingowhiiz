import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getEnvironment } from "@/config/env";
import { verifyOtp } from "@/features/auth/application/service";
import { OTP_CODE_MAX_LENGTH } from "@/features/auth/domain/otp-policy";
import { resolveClientIdentity } from "@/features/auth/infrastructure/client-network";
import {
  sessionCookieName,
  sessionCookieOptions,
} from "@/features/auth/infrastructure/cookies";
import {
  assertJsonRequest,
  authErrorResponse,
  privateHeaders,
  requestIdFor,
} from "@/features/auth/infrastructure/http";

const schema = z
  .object({
    phoneNumber: z.string().min(1).max(32),
    code: z.string().min(1).max(OTP_CODE_MAX_LENGTH),
  })
  .strict();
export async function POST(request: NextRequest) {
  const requestId = requestIdFor(request);
  try {
    assertJsonRequest(request);
    const input = schema.parse(await request.json());
    const environment = getEnvironment();
    const result = await verifyOtp({
      ...input,
      networkIdentity: resolveClientIdentity(request, environment),
      requestId,
    });
    const response = NextResponse.json(
      { ok: true, requestId, created: result.created },
      { headers: { ...privateHeaders, "x-request-id": requestId } },
    );
    response.cookies.set(sessionCookieName(environment), result.token, {
      ...sessionCookieOptions(environment),
      expires: result.expiresAt,
    });
    return response;
  } catch (error) {
    return authErrorResponse(error, requestId);
  }
}
