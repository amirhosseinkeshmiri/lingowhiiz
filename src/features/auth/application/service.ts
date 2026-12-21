import "server-only";
import { setTimeout as delay } from "node:timers/promises";
import { randomUUID, randomInt } from "node:crypto";
import { Prisma } from "@prisma/client";
import { getEnvironment } from "@/config/env";
import {
  ConflictError,
  RateLimitError,
  ExternalServiceError,
  UnauthorizedError,
  ValidationError,
} from "@/server/errors/app-error";
import { getPrisma } from "@/server/database/prisma";
import { normalizeDigits, normalizeIranianMobile } from "../domain/phone";
import { isValidOtpCode } from "../domain/otp-policy";
import {
  deriveOtpHash,
  derivePrivateIdentifier,
  generateOtp,
  generateSessionToken,
  hashSessionToken,
  verifyOtpHash,
} from "../domain/crypto";
import { rateLimiter } from "../infrastructure/rate-limit";
import {
  createSmsProvider,
  sendWithTimeout,
  type SmsProvider,
} from "../infrastructure/sms";

// Retry only a rolled-back database transaction, never the SMS provider call.
async function otpTransaction<T>(
  work: (tx: Prisma.TransactionClient) => Promise<T>,
) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await getPrisma().$transaction(work, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        timeout: 5000,
      });
    } catch (error) {
      if (
        attempt >= 4 ||
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        error.code !== "P2034"
      )
        throw error;
      await delay(randomInt(20, 50) * 2 ** attempt);
    }
  }
}

const requestLimits = {
  phone: [3, 900],
  network: [12, 900],
  global: [200, 60],
} as const;
const verifyLimits = {
  phone: [10, 900],
  network: [30, 900],
  global: [500, 60],
} as const;
const genericOtpError = "کد واردشده معتبر نیست یا منقضی شده است.";

async function applyLimits(
  kind: "request" | "verify",
  phoneKey: string,
  networkKey: string,
) {
  const policy = kind === "request" ? requestLimits : verifyLimits;
  const buckets = await Promise.allSettled([
    rateLimiter.consume(
      `${kind}:phone:${phoneKey}`,
      policy.phone[0],
      policy.phone[1],
    ),
    rateLimiter.consume(
      `${kind}:network:${networkKey}`,
      policy.network[0],
      policy.network[1],
    ),
    rateLimiter.consume(`${kind}:global`, policy.global[0], policy.global[1]),
  ]);
  let retry = 0;
  for (const bucket of buckets) {
    if (bucket.status !== "rejected") continue;
    if (!(bucket.reason instanceof RateLimitError)) throw bucket.reason;
    retry = Math.max(retry, bucket.reason.retryAfterSeconds ?? 1);
  }
  if (retry)
    throw new RateLimitError("تعداد درخواست‌ها زیاد است. کمی صبر کنید.", retry);
}

function phoneOrThrow(value: string) {
  const phone = normalizeIranianMobile(value);
  if (!phone) throw new ValidationError("شماره موبایل معتبر نیست.");
  return phone;
}

type RequestInput = {
  phoneNumber: string;
  networkIdentity: string;
  requestId: string;
  smsProvider?: SmsProvider;
};
export async function requestOtp(input: RequestInput) {
  const { retryAfterSeconds } = await sendChallenge(input, "SIGN_IN");
  return { retryAfterSeconds };
}

export function requestPhoneVerification(input: RequestInput) {
  return sendChallenge(input, "PHONE_VERIFICATION");
}

async function sendChallenge(
  input: RequestInput,
  purpose: "SIGN_IN" | "PHONE_VERIFICATION",
) {
  const environment = getEnvironment();
  const phoneNumber = phoneOrThrow(input.phoneNumber);
  const phoneKey = derivePrivateIdentifier(
    phoneNumber,
    environment.auth.otpHashSecret,
    "rate-phone",
  );
  const networkKey = derivePrivateIdentifier(
    input.networkIdentity,
    environment.auth.otpHashSecret,
    "rate-network",
  );
  await applyLimits("request", phoneKey, networkKey);
  const now = new Date();
  const challengeId = randomUUID();
  const provider = input.smsProvider ?? createSmsProvider(environment);
  const applicationCode =
    provider.otpOrigin === "application"
      ? generateOtp(environment.auth.otpLength)
      : undefined;
  const pendingCodeHash = deriveOtpHash({
    challengeId,
    code: `pending:${randomUUID()}`,
    secret: environment.auth.otpHashSecret,
  });
  const expiresAt = new Date(
    now.getTime() + environment.auth.otpExpirationSeconds * 1000,
  );
  const resendAfter = new Date(
    now.getTime() + environment.auth.otpResendCooldownSeconds * 1000,
  );
  const recipientHash = derivePrivateIdentifier(
    phoneNumber,
    environment.auth.otpHashSecret,
    "sms-recipient",
  );
  const prisma = getPrisma();

  await otpTransaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${phoneNumber}, 0))::text AS lock`;
    const latest = await tx.otpChallenge.findFirst({
      where: {
        phoneNumber,
        purpose,
        consumedAt: null,
        ...(purpose === "SIGN_IN" ? { invalidatedAt: null } : {}),
      },
      orderBy: { createdAt: "desc" },
    });
    if (latest && latest.resendAfter > now)
      throw new RateLimitError(
        "برای ارسال دوباره کد کمی صبر کنید.",
        Math.ceil((latest.resendAfter.getTime() - now.getTime()) / 1000),
      );
    await tx.otpChallenge.updateMany({
      where: {
        phoneNumber,
        purpose,
        consumedAt: null,
        invalidatedAt: null,
      },
      data: { invalidatedAt: now },
    });
    await tx.otpChallenge.create({
      data: {
        id: challengeId,
        phoneNumber,
        purpose,
        codeHash: pendingCodeHash,
        maxAttempts: environment.auth.otpMaxAttempts,
        expiresAt: now,
        resendAfter,
      },
    });
    await tx.smsDelivery.create({
      data: {
        otpChallengeId: challengeId,
        provider: provider.name,
        type: "OTP",
        recipientHash,
        status: "PENDING",
      },
    });
    await tx.auditLog.create({
      data: {
        action: "auth.otp_requested",
        entityType: "OtpChallenge",
        entityId: challengeId,
        requestId: input.requestId,
        metadata: { phoneKey: phoneKey.slice(0, 24) },
      },
    });
  });

  try {
    const result = await sendWithTimeout(
      provider,
      {
        phoneNumber,
        ...(applicationCode === undefined ? {} : { code: applicationCode }),
        expiresInSeconds: environment.auth.otpExpirationSeconds,
        requestId: input.requestId,
      },
      environment.sms.timeoutMs,
    );
    const readyCodeHash = deriveOtpHash({
      challengeId,
      code: result.code,
      secret: environment.auth.otpHashSecret,
    });
    await otpTransaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${phoneNumber}, 0))::text AS lock`;
      const finalized = await tx.otpChallenge.updateMany({
        where: {
          id: challengeId,
          consumedAt: null,
          invalidatedAt: null,
        },
        data: { codeHash: readyCodeHash, expiresAt },
      });
      if (finalized.count !== 1) throw new ExternalServiceError();
      await tx.smsDelivery.updateMany({
        where: { otpChallengeId: challengeId },
        data: {
          status: "SENT",
          attemptCount: result.attempts,
          ...(result.providerMessageId
            ? { providerMessageId: result.providerMessageId }
            : {}),
          sentAt: new Date(),
        },
      });
      await tx.auditLog.create({
        data: {
          action: "auth.sms_attempted",
          entityType: "OtpChallenge",
          entityId: challengeId,
          requestId: input.requestId,
          metadata: { provider: provider.name, attempts: result.attempts },
        },
      });
    });
  } catch (error) {
    await prisma.$transaction([
      prisma.otpChallenge.updateMany({
        where: { id: challengeId, consumedAt: null },
        data: { invalidatedAt: new Date() },
      }),
      prisma.smsDelivery.updateMany({
        where: { otpChallengeId: challengeId },
        data: {
          status: "FAILED",
          attemptCount: 1,
          failureCategory: "provider_failure",
          failureSummary: "SMS delivery failed",
        },
      }),
      prisma.auditLog.create({
        data: {
          action: "auth.sms_failed",
          entityType: "OtpChallenge",
          entityId: challengeId,
          requestId: input.requestId,
        },
      }),
    ]);
    throw error;
  }
  return {
    challengeId,
    retryAfterSeconds: Math.max(
      0,
      Math.ceil((resendAfter.getTime() - Date.now()) / 1000),
    ),
  };
}

type VerifyInput = {
  phoneNumber: string;
  code: string;
  networkIdentity: string;
  requestId: string;
};

export async function consumeOtp<T>(
  input: VerifyInput,
  scope:
    | { purpose: "SIGN_IN" }
    | { purpose: "PHONE_VERIFICATION"; challengeId: string },
  complete: (
    tx: Prisma.TransactionClient,
    phoneNumber: string,
    now: Date,
    challengeId: string,
  ) => Promise<T>,
) {
  const environment = getEnvironment();
  const phoneNumber = phoneOrThrow(input.phoneNumber);
  const code = normalizeDigits(input.code);
  if (!isValidOtpCode(code)) throw new UnauthorizedError(genericOtpError);
  const phoneKey = derivePrivateIdentifier(
    phoneNumber,
    environment.auth.otpHashSecret,
    "rate-phone",
  );
  const networkKey = derivePrivateIdentifier(
    input.networkIdentity,
    environment.auth.otpHashSecret,
    "rate-network",
  );
  await applyLimits("verify", phoneKey, networkKey);
  const result = await otpTransaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${phoneNumber}, 0))::text AS lock`;
    const now = new Date();
    const challenge = await tx.otpChallenge.findFirst({
      where: {
        phoneNumber,
        purpose: scope.purpose,
        ...(scope.purpose === "PHONE_VERIFICATION"
          ? { id: scope.challengeId }
          : {}),
        consumedAt: null,
        invalidatedAt: null,
      },
      orderBy: { createdAt: "desc" },
    });
    if (
      !challenge ||
      challenge.expiresAt <= now ||
      challenge.attemptCount >= challenge.maxAttempts
    )
      throw new UnauthorizedError(genericOtpError);
    if (
      !verifyOtpHash({
        challengeId: challenge.id,
        code,
        secret: environment.auth.otpHashSecret,
        expectedHash: challenge.codeHash,
      })
    ) {
      const attempts = challenge.attemptCount + 1;
      await tx.otpChallenge.update({
        where: { id: challenge.id },
        data: {
          attemptCount: attempts,
          ...(attempts >= challenge.maxAttempts ? { invalidatedAt: now } : {}),
        },
      });
      await tx.auditLog.create({
        data: {
          action:
            attempts >= challenge.maxAttempts
              ? "auth.otp_exhausted"
              : "auth.otp_verification_failed",
          entityType: "OtpChallenge",
          entityId: challenge.id,
          requestId: input.requestId,
          metadata: { phoneKey: phoneKey.slice(0, 24), attempt: attempts },
        },
      });
      return { ok: false as const };
    }
    const consumed = await tx.otpChallenge.updateMany({
      where: { id: challenge.id, consumedAt: null, invalidatedAt: null },
      data: { consumedAt: now },
    });
    if (consumed.count !== 1) throw new UnauthorizedError(genericOtpError);
    return {
      ok: true as const,
      value: await complete(tx, phoneNumber, now, challenge.id),
    };
  });
  if (!result.ok) throw new UnauthorizedError(genericOtpError);
  return result.value;
}

export async function verifyOtp(input: VerifyInput) {
  const environment = getEnvironment();
  const result = await consumeOtp(
    input,
    { purpose: "SIGN_IN" },
    async (tx, phoneNumber, now, challengeId) => {
      const existing = await tx.user.findUnique({
        where: { phoneNumber },
        select: { id: true, status: true },
      });
      if (existing && existing.status !== "ACTIVE")
        return { suspended: true as const };
      const user = existing
        ? await tx.user.update({
            where: { id: existing.id },
            data: { lastAuthenticatedAt: now },
          })
        : await tx.user.create({
            data: { phoneNumber, lastAuthenticatedAt: now },
          });
      const studentRole = await tx.role.findUnique({
        where: { key: "student" },
      });
      if (!studentRole) throw new ConflictError("پیکربندی نقش پایه کامل نیست.");
      await tx.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId: studentRole.id } },
        update: {},
        create: { userId: user.id, roleId: studentRole.id },
      });
      await tx.session.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: now },
      });
      const token = generateSessionToken();
      const session = await tx.session.create({
        data: {
          tokenHash: hashSessionToken(token),
          userId: user.id,
          expiresAt: new Date(
            now.getTime() + environment.auth.sessionTtlSeconds * 1000,
          ),
        },
      });
      await tx.auditLog.createMany({
        data: [
          {
            actorUserId: user.id,
            action: "auth.otp_verification_succeeded",
            entityType: "OtpChallenge",
            entityId: challengeId,
            requestId: input.requestId,
          },
          {
            actorUserId: user.id,
            action: "auth.session_created",
            entityType: "Session",
            entityId: session.id,
            requestId: input.requestId,
          },
          {
            actorUserId: user.id,
            action: "auth.completed",
            entityType: "User",
            entityId: user.id,
            requestId: input.requestId,
          },
        ],
      });
      return {
        suspended: false as const,
        created: !existing,
        token,
        user: { id: user.id },
        expiresAt: session.expiresAt,
      };
    },
  );
  if (result.suspended)
    throw new UnauthorizedError(
      "حساب شما غیرفعال است. با پشتیبانی تماس بگیرید.",
    );
  return result;
}
