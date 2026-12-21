import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { assertDisposableTestDatabase } from "@/server/database/database-url";
import { getPrisma } from "@/server/database/prisma";
import { DevelopmentSmsProvider } from "@/features/auth/infrastructure/sms";
import { verifyOtp } from "@/features/auth/application/service";
import {
  beginParticipation,
  cancelParticipation,
  confirmParticipation,
  parseParticipation,
  unavailableMessage,
} from "./public-intake";

function participant(name: string, mobile = "۰۹۱۲-۰۰۰-۰۸۸۸") {
  const form = new FormData();
  form.set("fullName", name);
  form.set("mobile", mobile);
  return parseParticipation(form);
}

it("accepts single names, compound names and local numerals only for campaign intake", () => {
  for (const name of [
    "علی",
    "Sara",
    "محمدرضا احمدی",
    "علی‌رضا",
    "O’Neil",
    "سَعيد",
    "Anne-Marie",
  ])
    expect(participant(name).normalizedPhoneNumber).toBe("+989120000888");
  expect(participant("  سارا    احمدی  ", "٠٩١٢٠٠٠٠٨٨٨")).toEqual({
    firstName: "سارا",
    lastName: "احمدی",
    normalizedPhoneNumber: "+989120000888",
  });
  for (const name of ["", "   ", "123", "۳۴۵", "!!!", "علی۴", "a".repeat(61)])
    expect(() => participant(name)).toThrow();
});

it("binds the code to one guest attempt, rolls back failures, and keeps one CRM record", async () => {
  assertDisposableTestDatabase(process.env.DATABASE_URL!);
  const db = getPrisma();
  const slug = "otp-" + randomUUID();
  const data = participant("علی");
  const phoneNumber = data.normalizedPhoneNumber;
  const context = { networkIdentity: slug, requestId: randomUUID() };
  let code = "";
  const send = () =>
    beginParticipation(slug, data, {
      ...context,
      smsProvider: new DevelopmentSmsProvider(true, (value) => {
        code = value;
      }),
    });
  const campaign = await db.campaign.create({
    data: {
      slug,
      internalName: slug,
      publicationStatus: "PUBLISHED",
      startsAt: new Date(Date.now() - 60000),
      endsAt: new Date(Date.now() + 60000),
    },
  });
  const where = { campaignId: campaign.id };
  try {
    const { attempt } = await send();
    const confirm = () =>
      confirmParticipation(slug, data, attempt, code, context);
    await expect(send()).rejects.toMatchObject({ code: "RATE_LIMITED" });
    await expect(
      verifyOtp({ ...context, phoneNumber, code }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(
      confirmParticipation(slug + "x", data, attempt, code, context),
    ).rejects.toThrow();
    await expect(
      confirmParticipation(slug, participant("Ali"), attempt, code, context),
    ).rejects.toThrow();
    await expect(
      confirmParticipation(
        slug,
        data,
        attempt,
        code === "000000" ? "111111" : "000000",
        context,
      ),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(await db.campaignSubmission.count({ where })).toBe(0);
    await db.campaign.update({
      where: { slug },
      data: { endsAt: new Date(Date.now() - 1000) },
    });
    await expect(confirm()).rejects.toThrow(unavailableMessage);
    await expect(send()).rejects.toThrow(unavailableMessage);
    await db.campaign.update({
      where: { slug },
      data: { endsAt: campaign.endsAt, publicationStatus: "ARCHIVED" },
    });
    await expect(confirm()).rejects.toThrow(unavailableMessage);
    expect(
      (
        await db.otpChallenge.findUniqueOrThrow({
          where: { id: attempt.challengeId },
        })
      ).consumedAt,
    ).toBeNull();
    await db.campaign.update({
      where: { slug },
      data: { publicationStatus: "PUBLISHED" },
    });
    code = code.replace(/[0-9]/g, (x) => "٠١٢٣٤٥٦٧٨٩"[Number(x)]!);
    const results = await Promise.allSettled([confirm(), confirm(), confirm()]);
    expect(results.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    await expect(confirm()).rejects.toThrow();
    const record = await db.campaignSubmission.findFirstOrThrow({ where });
    expect(record).toMatchObject({ ...data, userId: null, linkedAt: null });
    expect(await db.user.findUnique({ where: { phoneNumber } })).toBeNull();
    await db.campaignSubmission.update({
      where: { id: record.id },
      data: { status: "CONTACTED" },
    });
    const retry = await send();
    await expect(
      confirmParticipation(slug, data, retry.attempt, code, context),
    ).resolves.toMatchObject({ duplicate: true });
    expect(await db.campaignSubmission.findMany({ where })).toMatchObject([
      { id: record.id, status: "CONTACTED" },
    ]);
  } finally {
    await db.campaignSubmission.deleteMany({ where });
    await db.campaign.delete({ where: { slug } });
    await db.otpChallenge.deleteMany({ where: { phoneNumber } });
  }
});

it("invalidates edits, expired attempts and replaced codes", async () => {
  assertDisposableTestDatabase(process.env.DATABASE_URL!);
  const db = getPrisma();
  const slug = "edit-" + randomUUID();
  const data = participant("Sara", "09120000889");
  const context = { networkIdentity: slug, requestId: randomUUID() };
  let code = "";
  const send = () =>
    beginParticipation(slug, data, {
      ...context,
      smsProvider: new DevelopmentSmsProvider(true, (value) => {
        code = value;
      }),
    });
  await db.campaign.create({
    data: {
      slug,
      internalName: slug,
      publicationStatus: "PUBLISHED",
      startsAt: new Date(Date.now() - 60000),
      endsAt: new Date(Date.now() + 60000),
    },
  });
  try {
    const { attempt } = await send();
    await cancelParticipation(slug, data, attempt);
    await expect(
      confirmParticipation(slug, data, attempt, code, context),
    ).rejects.toThrow();
    await expect(send()).rejects.toMatchObject({ code: "RATE_LIMITED" });
    await db.otpChallenge.update({
      where: { id: attempt.challengeId },
      data: { resendAfter: new Date(0) },
    });
    const next = await send();
    await db.otpChallenge.update({
      where: { id: next.attempt.challengeId },
      data: { expiresAt: new Date(0) },
    });
    await expect(
      confirmParticipation(slug, data, next.attempt, code, context),
    ).rejects.toThrow();
    expect(
      await db.campaignSubmission.count({ where: { campaign: { slug } } }),
    ).toBe(0);
  } finally {
    await db.otpChallenge.deleteMany({
      where: { phoneNumber: data.normalizedPhoneNumber },
    });
    await db.campaign.delete({ where: { slug } });
  }
});
