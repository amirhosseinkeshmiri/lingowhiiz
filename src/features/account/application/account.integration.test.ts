import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { assertDisposableTestDatabase } from "@/server/database/database-url";

import {
  getLearnerAccount,
  getLearnerContactDetail,
  getLearnerContacts,
  getRecentLearnerContacts,
} from "../infrastructure/queries";

describe("learner account ownership queries", () => {
  let prisma: PrismaClient;
  let ownerId: string;
  let otherId: string;

  beforeAll(async () => {
    const url = process.env.DATABASE_URL;
    if (!url)
      throw new Error(
        "DATABASE_URL is required for account integration tests.",
      );
    assertDisposableTestDatabase(url);
    prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: url }),
    });
    await prisma.contactSubmission.deleteMany({
      where: { subject: { startsWith: "phase12-" } },
    });
    await prisma.user.deleteMany({
      where: { phoneNumber: { in: ["+989141117701", "+989141117702"] } },
    });
    const [owner, other] = await Promise.all([
      prisma.user.create({
        data: {
          phoneNumber: "+989141117701",
          profile: {
            create: {
              displayName: "یادگیرنده فاز دوازده",
              firstName: "یادگیرنده",
              lastName: "آزمایشی",
            },
          },
        },
      }),
      prisma.user.create({ data: { phoneNumber: "+989141117702" } }),
    ]);
    ownerId = owner.id;
    otherId = other.id;
    for (let index = 0; index < 12; index += 1) {
      await prisma.contactSubmission.create({
        data: {
          userId: ownerId,
          fullName: "یادگیرنده فاز دوازده",
          normalizedPhoneNumber: "+989141117701",
          subject: `phase12-owner-${index.toString().padStart(2, "0")}`,
          message: `متن درخواست مالک شماره ${index}`,
          preferredContactMethod: "NO_PREFERENCE",
          sourcePage: "/contact",
          deduplicationHash: index.toString(16).padStart(64, "0"),
          submittedAt: new Date(Date.UTC(2026, 7, 1, 0, index)),
        },
      });
    }
    const foreign = await prisma.contactSubmission.create({
      data: {
        userId: otherId,
        assignedToUserId: otherId,
        fullName: "کاربر دیگر",
        normalizedPhoneNumber: "+989141117702",
        subject: "phase12-foreign",
        message: "متن درخواست کاربر دیگر",
        preferredContactMethod: "PHONE",
        sourcePage: "/contact",
        deduplicationHash: "f".repeat(64),
      },
    });
    await prisma.contactInternalNote.create({
      data: {
        contactSubmissionId: foreign.id,
        authorUserId: otherId,
        authorLabelSnapshot: "کارشناس داخلی",
        content: "یادداشت داخلی محرمانه فاز دوازده",
      },
    });
  });

  afterAll(async () => {
    if (!prisma) return;
    await prisma.contactSubmission.deleteMany({
      where: { subject: { startsWith: "phase12-" } },
    });
    await prisma.user.deleteMany({ where: { id: { in: [ownerId, otherId] } } });
    await prisma.$disconnect();
  });

  it("returns persisted account identity without inventing profile fields", async () => {
    await expect(getLearnerAccount(ownerId)).resolves.toMatchObject({
      id: ownerId,
      phoneNumber: "+989141117701",
      profile: {
        displayName: "یادگیرنده فاز دوازده",
        firstName: "یادگیرنده",
        lastName: "آزمایشی",
      },
    });
  });

  it("orders, bounds, and paginates only the owner's contacts", async () => {
    const first = await getLearnerContacts(ownerId, 1);
    expect(first.items).toHaveLength(10);
    expect(first.pageCount).toBe(2);
    expect(first.items[0]?.subject).toBe("phase12-owner-11");
    const last = await getLearnerContacts(ownerId, 999);
    expect(last.page).toBe(2);
    expect(last.items).toHaveLength(2);
    expect(await getRecentLearnerContacts(ownerId)).toHaveLength(3);
  });

  it("prevents cross-user detail access and returns an allowlisted DTO", async () => {
    const own = await prisma.contactSubmission.findFirstOrThrow({
      where: { userId: ownerId },
      select: { id: true },
    });
    const detail = await getLearnerContactDetail(own.id, ownerId);
    expect(detail.id).toBe(own.id);
    expect(JSON.stringify(detail)).not.toContain("internalNotes");
    expect(JSON.stringify(detail)).not.toContain("assignedToUserId");
    const foreign = await prisma.contactSubmission.findFirstOrThrow({
      where: { subject: "phase12-foreign" },
      select: { id: true },
    });
    await expect(
      getLearnerContactDetail(foreign.id, ownerId),
    ).rejects.toThrow();
  });
});
