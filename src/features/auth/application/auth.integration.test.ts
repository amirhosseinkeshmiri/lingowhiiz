import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { assertDisposableTestDatabase } from "@/server/database/database-url";
import { contactScope } from "@/features/crm/queries";
import { getEnvironment } from "@/config/env";
import { getPrisma } from "@/server/database/prisma";
import { deriveOtpHash, hashSessionToken } from "../domain/crypto";
import { requestOtp, verifyOtp } from "./service";
import type { SmsProvider } from "../infrastructure/sms";

const phoneNumber = "+989121112233";
let deliveredCode = "";
const provider: SmsProvider = {
  name: "test-memory",
  otpOrigin: "provider",
  async sendOtp(input) {
    expect(input.code).toBeUndefined();
    deliveredCode = "3741437410";
    return {
      code: deliveredCode,
      providerMessageId: "test-message",
      attempts: 1,
    };
  },
};

function providerWithCode(code: string): SmsProvider {
  return {
    name: "test-provider-generated",
    otpOrigin: "provider",
    async sendOtp() {
      return { code, attempts: 1 };
    },
  };
}

describe("mobile OTP authentication", () => {
  beforeAll(async () => {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl)
      throw new Error(
        "DATABASE_URL is required for database integration tests.",
      );
    assertDisposableTestDatabase(databaseUrl);
    const prisma = getPrisma();
    const user = await prisma.user.findUnique({ where: { phoneNumber } });
    if (user) await prisma.user.delete({ where: { id: user.id } });
    await prisma.otpChallenge.deleteMany({ where: { phoneNumber } });
  });
  afterAll(async () => {
    const prisma = getPrisma();
    const user = await prisma.user.findUnique({ where: { phoneNumber } });
    if (user) await prisma.user.delete({ where: { id: user.id } });
    await prisma.otpChallenge.deleteMany({ where: { phoneNumber } });
    await prisma.$disconnect();
  });

  it("persists only a challenge hash and safe delivery metadata", async () => {
    const publicResult = await requestOtp({
      phoneNumber,
      networkIdentity: "integration-network",
      requestId: "integration-request-001",
      smsProvider: provider,
    });
    expect(Object.keys(publicResult)).toEqual(["retryAfterSeconds"]);
    expect(publicResult.retryAfterSeconds).toBeGreaterThan(0);
    expect(publicResult.retryAfterSeconds).toBeLessThanOrEqual(60);
    expect(JSON.stringify(publicResult)).not.toContain(deliveredCode);
    const challenge = await getPrisma().otpChallenge.findFirstOrThrow({
      where: { phoneNumber },
      orderBy: { createdAt: "desc" },
    });
    expect(deliveredCode).toMatch(/^\d{10}$/);
    expect(challenge.codeHash).toBe(
      deriveOtpHash({
        challengeId: challenge.id,
        code: deliveredCode,
        secret: getEnvironment().auth.otpHashSecret,
      }),
    );
    const delivery = await getPrisma().smsDelivery.findFirstOrThrow({
      where: { otpChallengeId: challenge.id },
    });
    expect(delivery).toMatchObject({ provider: "test-memory", status: "SENT" });
    expect(JSON.stringify(delivery)).not.toContain(deliveredCode);
    const audits = await getPrisma().auditLog.findMany({
      where: { entityId: challenge.id },
    });
    expect(JSON.stringify(audits)).not.toContain(deliveredCode);
  });

  it("commits failed attempts and rejects incorrect codes generically", async () => {
    await expect(
      verifyOtp({
        phoneNumber,
        code: deliveredCode === "000000" ? "111111" : "000000",
        networkIdentity: "integration-network",
        requestId: "integration-verify-001",
      }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    const challenge = await getPrisma().otpChallenge.findFirstOrThrow({
      where: { phoneNumber },
      orderBy: { createdAt: "desc" },
    });
    expect(challenge.attemptCount).toBe(1);
  });

  it("consumes once, assigns student, and persists only the session hash", async () => {
    const authenticated = await verifyOtp({
      phoneNumber,
      code: deliveredCode,
      networkIdentity: "integration-network",
      requestId: "integration-verify-002",
    });
    expect(authenticated.created).toBe(true);
    expect(
      await getPrisma().user.count({ where: { ...contactScope, phoneNumber } }),
    ).toBe(1);
    const stored = await getPrisma().session.findUniqueOrThrow({
      where: { tokenHash: hashSessionToken(authenticated.token) },
      include: { user: { include: { roles: { include: { role: true } } } } },
    });
    expect(stored.tokenHash).not.toBe(authenticated.token);
    expect(stored.user.roles.map(({ role }) => role.key)).toContain("student");
    await expect(
      verifyOtp({
        phoneNumber,
        code: deliveredCode,
        networkIdentity: "integration-network",
        requestId: "integration-verify-003",
      }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("reuses the same learner on a fresh sign-in", async () => {
    const context = {
      phoneNumber,
      networkIdentity: "integration-network",
      requestId: "return-login-001",
    };
    await requestOtp({ ...context, smsProvider: provider });
    const result = await verifyOtp({ ...context, code: deliveredCode });
    expect(result.created).toBe(false);
    expect(
      await getPrisma().user.count({ where: { ...contactScope, phoneNumber } }),
    ).toBe(1);
  });
  it("keeps an invalid provider response from creating a usable challenge", async () => {
    const invalidPhone = "+989121112244";
    const invalidProvider: SmsProvider = {
      name: "test-invalid-provider",
      otpOrigin: "provider",
      async sendOtp() {
        return { code: "", attempts: 1 };
      },
    };
    await expect(
      requestOtp({
        phoneNumber: invalidPhone,
        networkIdentity: "integration-invalid-network",
        requestId: "integration-invalid-provider",
        smsProvider: invalidProvider,
      }),
    ).rejects.toMatchObject({ code: "EXTERNAL_SERVICE_ERROR" });
    const challenge = await getPrisma().otpChallenge.findFirstOrThrow({
      where: { phoneNumber: invalidPhone },
      orderBy: { createdAt: "desc" },
    });
    expect(challenge.invalidatedAt).not.toBeNull();
    await expect(
      verifyOtp({
        phoneNumber: invalidPhone,
        code: "123456",
        networkIdentity: "integration-invalid-network",
        requestId: "integration-invalid-verify",
      }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await getPrisma().otpChallenge.deleteMany({
      where: { phoneNumber: invalidPhone },
    });
  });

  it("continues enforcing expiry and maximum attempts", async () => {
    const expiredPhone = "+989121112255";
    const exhaustedPhone = "+989121112266";
    const code = "1234567890";
    for (const [testPhone, state] of [
      [expiredPhone, "expired"],
      [exhaustedPhone, "exhausted"],
    ] as const) {
      await requestOtp({
        phoneNumber: testPhone,
        networkIdentity: `integration-${state}-network`,
        requestId: `integration-${state}-request`,
        smsProvider: providerWithCode(code),
      });
      const challenge = await getPrisma().otpChallenge.findFirstOrThrow({
        where: { phoneNumber: testPhone },
        orderBy: { createdAt: "desc" },
      });
      await getPrisma().otpChallenge.update({
        where: { id: challenge.id },
        data:
          state === "expired"
            ? { expiresAt: new Date(Date.now() - 1_000) }
            : { attemptCount: challenge.maxAttempts },
      });
      await expect(
        verifyOtp({
          phoneNumber: testPhone,
          code,
          networkIdentity: `integration-${state}-network`,
          requestId: `integration-${state}-verify`,
        }),
      ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
      await getPrisma().otpChallenge.deleteMany({
        where: { phoneNumber: testPhone },
      });
    }
  });
});
