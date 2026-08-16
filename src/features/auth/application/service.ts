import "server-only";
import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { getEnvironment } from "@/config/env";
import {
  ConflictError,
  ExternalServiceError,
  UnauthorizedError,
  ValidationError,
} from "@/server/errors/app-error";
import { getPrisma } from "@/server/database/prisma";
import { normalizeIranianMobile } from "../domain/phone";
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
  await Promise.all([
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
}

function phoneOrThrow(value: string) {
  const phone = normalizeIranianMobile(value);
  if (!phone) throw new ValidationError("شماره موبایل معتبر نیست.");
  return phone;
}

export async function requestOtp(input: {
  phoneNumber: string;
  networkIdentity: string;
  requestId: string;
  smsProvider?: SmsProvider;
}) {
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

  await prisma.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${phoneNumber}, 0))::text AS lock`;
      const latest = await tx.otpChallenge.findFirst({
        where: {
          phoneNumber,
          purpose: "SIGN_IN",
          consumedAt: null,
          invalidatedAt: null,
        },
        orderBy: { createdAt: "desc" },
      });
      if (latest && latest.resendAfter > now)
        throw new ConflictError("برای ارسال دوباره کد کمی صبر کنید.");
      await tx.otpChallenge.updateMany({
        where: {
          phoneNumber,
          purpose: "SIGN_IN",
          consumedAt: null,
          invalidatedAt: null,
        },
        data: { invalidatedAt: now },
      });
      await tx.otpChallenge.create({
        data: {
          id: challengeId,
          phoneNumber,
          purpose: "SIGN_IN",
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
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      timeout: 5_000,
    },
  );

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
    await prisma.$transaction(
      async (tx) => {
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
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        timeout: 5_000,
      },
    );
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
  return { retryAfterSeconds: environment.auth.otpResendCooldownSeconds };
}

export async function verifyOtp(input: {
  phoneNumber: string;
  code: string;
  networkIdentity: string;
  requestId: string;
}) {
  const environment = getEnvironment();
  const phoneNumber = phoneOrThrow(input.phoneNumber);
  if (!isValidOtpCode(input.code)) throw new UnauthorizedError(genericOtpError);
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
  const now = new Date();
  const result = await getPrisma().$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${phoneNumber}, 0))::text AS lock`;
      const challenge = await tx.otpChallenge.findFirst({
        where: {
          phoneNumber,
          purpose: "SIGN_IN",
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
          code: input.code,
          secret: environment.auth.otpHashSecret,
          expectedHash: challenge.codeHash,
        })
      ) {
        const attempts = challenge.attemptCount + 1;
        await tx.otpChallenge.update({
          where: { id: challenge.id },
          data: {
            attemptCount: attempts,
            ...(attempts >= challenge.maxAttempts
              ? { invalidatedAt: now }
              : {}),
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
      const user = await tx.user.upsert({
        where: { phoneNumber },
        update: { lastAuthenticatedAt: now },
        create: { phoneNumber, lastAuthenticatedAt: now },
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
            entityId: challenge.id,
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
        ok: true as const,
        token,
        user: { id: user.id },
        expiresAt: session.expiresAt,
      };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      timeout: 5_000,
    },
  );
  if (!result.ok) throw new UnauthorizedError(genericOtpError);
  return result;
}
