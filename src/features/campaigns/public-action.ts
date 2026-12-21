"use server";

import { headers } from "next/headers";
import { NextRequest } from "next/server";
import { getEnvironment } from "@/config/env";
import { resolveClientIdentity } from "@/features/auth/infrastructure/client-network";
import { rateLimiter } from "@/features/auth/infrastructure/rate-limit";
import { contactRateLimitKeys } from "@/features/contact/domain/abuse";
import { assertSameOriginHeaders } from "@/server/security/same-origin";
import { resolveRequestId } from "@/server/security/request-id";
import { actionErrorMessage } from "@/server/errors/action-error";
import { RateLimitError, ValidationError } from "@/server/errors/app-error";
import {
  parseParticipation,
  beginParticipation,
  cancelParticipation,
  confirmParticipation,
  type Attempt,
} from "./public-intake";

export async function submitCampaign(
  slug: string,
  form: FormData,
  attempt: Attempt | null,
) {
  const intent = form.get("intent");
  try {
    const incoming = await headers();
    assertSameOriginHeaders(incoming);
    const data = parseParticipation(form);
    const env = getEnvironment();
    const context = {
      networkIdentity: resolveClientIdentity(
        new NextRequest(env.appUrl, { headers: incoming }),
        env,
      ),
      requestId: resolveRequestId(incoming.get("x-request-id")),
    };
    if (intent === "edit" && attempt) {
      await cancelParticipation(slug, data, attempt);
      return { step: "edit" as const };
    }
    if (intent === "verify" && attempt) {
      const code = form.get("code");
      if (typeof code !== "string" || code.length > 12)
        throw new ValidationError("کد تأیید را وارد کنید.");
      return {
        step: "done" as const,
        ...(await confirmParticipation(slug, data, attempt, code, context)),
      };
    }
    if (intent !== "send") throw new ValidationError("درخواست معتبر نیست.");
    const keys = contactRateLimitKeys({
      phoneNumber: data.normalizedPhoneNumber,
      networkIdentity: context.networkIdentity,
      secret: env.auth.otpHashSecret,
    });
    await Promise.all([
      rateLimiter.consume(`campaign:phone:${keys.phone}`, 10, 900),
      rateLimiter.consume(`campaign:network:${keys.network}`, 100, 900),
      rateLimiter.consume("campaign:global", 300, 60),
    ]);
    return {
      step: "otp" as const,
      ...(await beginParticipation(slug, data, context)),
    };
  } catch (error) {
    return {
      step: "error" as const,
      retryAfterSeconds:
        error instanceof RateLimitError ? error.retryAfterSeconds : undefined,
      message: actionErrorMessage(
        error,
        "درخواست انجام نشد. لطفاً دوباره تلاش کنید.",
      ),
    };
  }
}
