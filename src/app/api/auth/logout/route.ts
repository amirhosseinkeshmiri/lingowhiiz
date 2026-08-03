import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getEnvironment } from "@/config/env";
import { getPrisma } from "@/server/database/prisma";
import { hashSessionToken } from "@/features/auth/domain/crypto";
import {
  sessionCookieName,
  sessionCookieOptions,
} from "@/features/auth/infrastructure/cookies";
import {
  assertSameOrigin,
  authErrorResponse,
  privateHeaders,
  requestIdFor,
} from "@/features/auth/infrastructure/http";
export async function POST(request: NextRequest) {
  const requestId = requestIdFor(request);
  const environment = getEnvironment();
  const cookieName = sessionCookieName(environment);
  try {
    assertSameOrigin(request);
    const token = request.cookies.get(cookieName)?.value;
    if (token) {
      const session = await getPrisma().session.findUnique({
        where: { tokenHash: hashSessionToken(token) },
      });
      if (session && !session.revokedAt)
        await getPrisma().$transaction([
          getPrisma().session.update({
            where: { id: session.id },
            data: { revokedAt: new Date() },
          }),
          getPrisma().auditLog.create({
            data: {
              actorUserId: session.userId,
              action: "auth.logout_completed",
              entityType: "Session",
              entityId: session.id,
              requestId,
            },
          }),
        ]);
    }
    const response = NextResponse.json(
      { ok: true, requestId },
      { headers: { ...privateHeaders, "x-request-id": requestId } },
    );
    response.cookies.set(cookieName, "", {
      ...sessionCookieOptions(environment),
      maxAge: 0,
      expires: new Date(0),
    });
    return response;
  } catch (error) {
    return authErrorResponse(error, requestId);
  }
}
