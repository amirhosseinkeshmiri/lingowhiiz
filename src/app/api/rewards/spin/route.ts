import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { spinRewardWheel } from "@/features/rewards/application/spin-service";
import { requireApiUser } from "@/features/auth/application/session";
import {
  assertJsonRequest,
  assertSameOrigin,
  authErrorResponse,
  privateHeaders,
  requestIdFor,
} from "@/features/auth/infrastructure/http";

export async function POST(request: NextRequest) {
  const requestId = requestIdFor(request);
  try {
    assertJsonRequest(request);
    assertSameOrigin(request);
    const { user } = await requireApiUser();
    const result = await spinRewardWheel({ userId: user.id, requestId });
    return NextResponse.json(
      { ok: true, result, requestId },
      { headers: { ...privateHeaders, "x-request-id": requestId } },
    );
  } catch (error) {
    return authErrorResponse(error, requestId);
  }
}
