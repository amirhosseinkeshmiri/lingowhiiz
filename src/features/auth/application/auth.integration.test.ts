import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { assertDisposableTestDatabase } from "@/server/database/database-url";
import { getPrisma } from "@/server/database/prisma";
import { hashSessionToken } from "../domain/crypto";
import { requestOtp, verifyOtp } from "./service";
import type { SmsProvider } from "../infrastructure/sms";

const phoneNumber = "+989121112233";
let deliveredCode = "";
const provider: SmsProvider = {
  name: "test-memory",
  async sendOtp(input) {
    deliveredCode = input.code;
    return { providerMessageId: "test-message", attempts: 1 };
  },
};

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
    await requestOtp({
      phoneNumber,
      networkIdentity: "integration-network",
      requestId: "integration-request-001",
      smsProvider: provider,
    });
    const challenge = await getPrisma().otpChallenge.findFirstOrThrow({
      where: { phoneNumber },
      orderBy: { createdAt: "desc" },
    });
    expect(deliveredCode).toMatch(/^\d{6}$/);
    expect(challenge.codeHash).not.toContain(deliveredCode);
    const delivery = await getPrisma().smsDelivery.findFirstOrThrow({
      where: { otpChallengeId: challenge.id },
    });
    expect(delivery).toMatchObject({ provider: "test-memory", status: "SENT" });
    expect(JSON.stringify(delivery)).not.toContain(deliveredCode);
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
});
