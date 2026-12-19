import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { expect, it } from "vitest";
import { assertDisposableTestDatabase } from "@/server/database/database-url";
import {
  parseParticipation,
  recordParticipation,
  unavailableMessage,
} from "./public-intake";

it("deduplicates concurrent guests and enforces the published window at write time", async () => {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("A disposable DATABASE_URL is required.");
  assertDisposableTestDatabase(url);
  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: url }),
  });
  const now = new Date();
  const slug = `test-${randomUUID()}`;
  const form = new FormData();
  form.set("fullName", "  سارا   احمدی ");
  form.set("mobile", "۰۹۱۲-۰۰۰-۰۸۸۸");
  const data = parseParticipation(form);
  expect(data.normalizedPhoneNumber).toBe("+989120000888");
  try {
    const campaign = await db.campaign.create({
      data: {
        slug,
        internalName: "آزمون هم‌زمانی",
        publicationStatus: "PUBLISHED",
        startsAt: now,
        endsAt: new Date(now.getTime() + 1000),
      },
    });
    const submit = (offset: number) =>
      recordParticipation(
        db,
        slug,
        data,
        () => new Date(now.getTime() + offset),
      );
    await expect(submit(-1)).rejects.toThrow(unavailableMessage);
    await expect(submit(1000)).rejects.toThrow(unavailableMessage);
    const results = await Promise.all(
      Array.from({ length: 5 }, () => submit(0)),
    );
    expect(new Set(results).size).toBe(1);
    const records = await db.campaignSubmission.findMany({
      where: { campaignId: campaign.id },
    });
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({ ...data, userId: null, linkedAt: null });
    expect(
      await db.user.findUnique({
        where: { phoneNumber: data.normalizedPhoneNumber },
      }),
    ).toBeNull();
    await db.campaign.update({
      where: { id: campaign.id },
      data: { publicationStatus: "ARCHIVED" },
    });
    await expect(submit(1)).rejects.toThrow(unavailableMessage);
    expect(
      await db.campaignSubmission.count({ where: { campaignId: campaign.id } }),
    ).toBe(1);
  } finally {
    await db.campaignSubmission.deleteMany({ where: { campaign: { slug } } });
    await db.campaign.deleteMany({ where: { slug } });
    await db.$disconnect();
  }
});
