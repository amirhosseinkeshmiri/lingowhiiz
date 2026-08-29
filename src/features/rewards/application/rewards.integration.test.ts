import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { assertDisposableTestDatabase } from "@/server/database/database-url";
import { getPrisma } from "@/server/database/prisma";
import { ConflictError } from "@/server/errors/app-error";

import { getPublicRewardWheel } from "../infrastructure/queries";
import { spinRewardWheel } from "./spin-service";

describe("reward wheel persistence and concurrency", () => {
  const suffix = randomUUID().slice(0, 8);
  const phone = (number: number) =>
    `+9891555${String(number).padStart(5, "0")}`;
  let wheelId = "";
  let prizeId = "";
  const userIds: string[] = [];

  beforeAll(async () => {
    const url = process.env.DATABASE_URL;
    if (!url)
      throw new Error("DATABASE_URL is required for reward integration tests.");
    assertDisposableTestDatabase(url);
    const prisma = getPrisma();
    const users = await Promise.all(
      [1, 2, 3, 4].map((value) =>
        prisma.user.create({ data: { phoneNumber: phone(value) } }),
      ),
    );
    userIds.push(...users.map(({ id }) => id));
    const prize = await prisma.rewardPrize.create({
      data: {
        internalName: `limited-${suffix}`,
        publicTitle: "مشاوره تست",
        type: "FREE_CONSULTATION",
        stock: 2,
      },
    });
    const none = await prisma.rewardPrize.create({
      data: {
        internalName: `none-${suffix}`,
        publicTitle: "بدون جایزه",
        type: "NONE",
      },
    });
    prizeId = prize.id;
    const wheel = await prisma.rewardWheel.create({
      data: {
        internalName: `integration-${suffix}`,
        title: "گردونه تست",
        slug: `integration-${suffix}`,
        publicDescription: "گردونه مخصوص آزمون یکپارچگی",
        status: "PUBLISHED",
        isActive: true,
        publishedAt: new Date(),
        segments: {
          create: [
            { prizeId: prize.id, label: "مشاوره", weight: 10, sortOrder: 0 },
            { prizeId: none.id, label: "بدون جایزه", weight: 1, sortOrder: 1 },
            { prizeId: none.id, label: "فرصت بعد", weight: 1, sortOrder: 2 },
            { prizeId: none.id, label: "این بار نه", weight: 1, sortOrder: 3 },
          ],
        },
      },
    });
    wheelId = wheel.id;
  });

  afterAll(async () => {
    const prisma = getPrisma();
    if (wheelId) {
      const prizeIds = (
        await prisma.rewardWheelSegment.findMany({
          where: { wheelId },
          select: { prizeId: true },
        })
      ).map(({ prizeId }) => prizeId);
      await prisma.rewardWheelSpin.deleteMany({ where: { wheelId } });
      await prisma.rewardWheelSegment.deleteMany({ where: { wheelId } });
      await prisma.rewardWheel.deleteMany({ where: { id: wheelId } });
      await prisma.rewardPrize.deleteMany({ where: { id: { in: prizeIds } } });
    }
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  });

  it("persists a server-selected snapshot and decrements finite stock", async () => {
    const result = await spinRewardWheel({
      userId: userIds[0]!,
      requestId: "reward-integration-1",
      randomBelow: () => 0,
    });
    expect(result).toMatchObject({
      winning: true,
      segmentOrder: 0,
      prizeTitle: "مشاوره تست",
    });
    expect(
      await getPrisma().rewardPrize.findUniqueOrThrow({
        where: { id: prizeId },
        select: { stock: true },
      }),
    ).toEqual({ stock: 1 });
    const stored = await getPrisma().rewardWheelSpin.findUniqueOrThrow({
      where: { userId_wheelId: { userId: userIds[0]!, wheelId } },
    });
    expect(stored.prizeTitleSnapshot).toBe("مشاوره تست");
  });

  it("allows only one finalized concurrent spin per user", async () => {
    const attempts = await Promise.allSettled([
      spinRewardWheel({
        userId: userIds[1]!,
        requestId: "reward-race-a",
        randomBelow: () => 0,
      }),
      spinRewardWheel({
        userId: userIds[1]!,
        requestId: "reward-race-b",
        randomBelow: () => 0,
      }),
    ]);
    expect(
      attempts.filter(({ status }) => status === "fulfilled"),
    ).toHaveLength(1);
    expect(
      await getPrisma().rewardWheelSpin.count({
        where: { userId: userIds[1]!, wheelId },
      }),
    ).toBe(1);
  });

  it("rejects repeat participation and does not expose another user's result", async () => {
    await expect(
      spinRewardWheel({ userId: userIds[0]!, requestId: "reward-repeat" }),
    ).rejects.toBeInstanceOf(ConflictError);
    expect((await getPublicRewardWheel(userIds[0]!))?.result).not.toBeNull();
    expect((await getPublicRewardWheel(userIds[2]!))?.result).toBeNull();
  });

  it("rejects future, ended, and inactive campaign states", async () => {
    const prisma = getPrisma();
    await prisma.rewardWheel.update({
      where: { id: wheelId },
      data: { startsAt: new Date(Date.now() + 60_000) },
    });
    await expect(
      spinRewardWheel({ userId: userIds[2]!, requestId: "future" }),
    ).rejects.toBeInstanceOf(ConflictError);
    await prisma.rewardWheel.update({
      where: { id: wheelId },
      data: { startsAt: null, endsAt: new Date(Date.now() - 1) },
    });
    await expect(
      spinRewardWheel({ userId: userIds[2]!, requestId: "ended" }),
    ).rejects.toBeInstanceOf(ConflictError);
    await prisma.rewardWheel.update({
      where: { id: wheelId },
      data: { endsAt: null, isActive: false },
    });
    await expect(
      spinRewardWheel({ userId: userIds[2]!, requestId: "inactive" }),
    ).rejects.toBeInstanceOf(ConflictError);
    await prisma.rewardWheel.update({
      where: { id: wheelId },
      data: { isActive: true },
    });
  });
});
