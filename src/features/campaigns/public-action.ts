"use server";

import { headers } from "next/headers";
import { NextRequest } from "next/server";
import { getEnvironment } from "@/config/env";
import { resolveClientIdentity } from "@/features/auth/infrastructure/client-network";
import { rateLimiter } from "@/features/auth/infrastructure/rate-limit";
import { contactRateLimitKeys } from "@/features/contact/domain/abuse";
import { getPrisma } from "@/server/database/prisma";
import { assertSameOriginHeaders } from "@/server/security/same-origin";
import { actionErrorMessage } from "@/server/errors/action-error";
import { parseParticipation, recordParticipation } from "./public-intake";

export async function submitCampaign(
  slug: string,
  _state: { ok: boolean; message: string },
  form: FormData,
) {
  try {
    const incoming = await headers();
    assertSameOriginHeaders(incoming);
    const data = parseParticipation(form);
    const env = getEnvironment();
    const keys = contactRateLimitKeys({
      phoneNumber: data.normalizedPhoneNumber,
      networkIdentity: resolveClientIdentity(
        new NextRequest(env.appUrl, { headers: incoming }),
        env,
      ),
      secret: env.auth.otpHashSecret,
    });
    await Promise.all([
      rateLimiter.consume(`campaign:phone:${keys.phone}`, 10, 900),
      rateLimiter.consume(`campaign:network:${keys.network}`, 100, 900),
      rateLimiter.consume("campaign:global", 300, 60),
    ]);
    return {
      ok: true,
      message: await recordParticipation(getPrisma(), slug, data),
    };
  } catch (error) {
    return {
      ok: false,
      message: actionErrorMessage(
        error,
        "ثبت درخواست انجام نشد. لطفاً دوباره تلاش کنید.",
      ),
    };
  }
}
