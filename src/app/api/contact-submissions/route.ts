import { Prisma } from "@prisma/client";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { getSession } from "@/features/auth/application/session";
import { resolveClientIdentity } from "@/features/auth/infrastructure/client-network";
import {
  assertSameOrigin,
  authErrorResponse,
  privateHeaders,
  requestIdFor,
} from "@/features/auth/infrastructure/http";
import { createContactSubmission } from "@/features/contact/application/submission-service";
import {
  honeypotProbeSchema,
  publicContactInputSchema,
} from "@/features/contact/domain/validation";
import { getEnvironment } from "@/config/env";
import { normalizeDatabaseError } from "@/server/database/errors";
import { getPrisma } from "@/server/database/prisma";
import {
  AppError,
  RateLimitError,
  ValidationError,
} from "@/server/errors/app-error";

const MAX_BODY_BYTES = 12_000;

function jsonHeaders(requestId: string) {
  const headers = new Headers(privateHeaders);
  headers.set("x-request-id", requestId);
  return headers;
}

export async function POST(request: NextRequest) {
  const requestId = requestIdFor(request);
  try {
    assertSameOrigin(request);
    if (
      request.headers.get("content-type")?.split(";")[0] !== "application/json"
    )
      throw new ValidationError("نوع محتوای درخواست معتبر نیست.");
    const declaredLength = Number(request.headers.get("content-length") ?? 0);
    if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES)
      throw new ValidationError("بدنه درخواست بیش از حد مجاز است.");
    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES)
      throw new ValidationError("بدنه درخواست بیش از حد مجاز است.");
    const body: unknown = JSON.parse(rawBody);
    const probe = honeypotProbeSchema.safeParse(body);
    if (probe.success && probe.data.website) {
      await getPrisma().auditLog.create({
        data: {
          action: "contact.abuse_honeypot",
          entityType: "ContactSubmission",
          requestId,
          metadata: { category: "honeypot" },
        },
      });
      return NextResponse.json(
        { ok: true, requestId },
        { headers: jsonHeaders(requestId) },
      );
    }
    const parsed = publicContactInputSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors = Object.fromEntries(
        Object.entries(parsed.error.flatten().fieldErrors).flatMap(
          ([key, messages]) => (messages?.[0] ? [[key, messages[0]]] : []),
        ),
      );
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "لطفاً خطاهای فرم را اصلاح کنید.",
            requestId,
            fieldErrors,
          },
        },
        { status: 400, headers: jsonHeaders(requestId) },
      );
    }
    const session = await getSession();
    await createContactSubmission({
      prisma: getPrisma(),
      data: parsed.data,
      ...(session ? { userId: session.user.id } : {}),
      networkIdentity: resolveClientIdentity(request, getEnvironment()),
      requestId,
    });
    return NextResponse.json(
      { ok: true, requestId },
      { headers: jsonHeaders(requestId) },
    );
  } catch (error) {
    if (error instanceof RateLimitError) {
      await getPrisma()
        .auditLog.create({
          data: {
            action: "contact.rate_limited",
            entityType: "ContactSubmission",
            requestId,
            metadata: { category: "submission" },
          },
        })
        .catch(() => undefined);
    }
    const normalized =
      error instanceof AppError
        ? error
        : error instanceof Prisma.PrismaClientKnownRequestError ||
            error instanceof Prisma.PrismaClientInitializationError
          ? normalizeDatabaseError(error)
          : error;
    return authErrorResponse(normalized, requestId);
  }
}
