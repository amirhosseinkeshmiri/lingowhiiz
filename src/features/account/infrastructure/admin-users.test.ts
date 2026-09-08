import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
}));

vi.mock("@/server/database/prisma", () => ({
  getPrisma: () => ({ user: { findMany: mocks.findMany } }),
}));

import { iterateUserExportRecords } from "./admin-users";

describe("admin user export query", () => {
  beforeEach(() => vi.clearAllMocks());

  it("counts and selects only attempts with authoritative persisted results", async () => {
    mocks.findMany.mockResolvedValue([
      {
        id: "user-1",
        phoneNumber: "+989121234567",
        status: "ACTIVE",
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        profile: null,
        roles: [],
        _count: { placementAttempts: 2 },
        placementAttempts: [
          {
            completedAt: new Date("2026-04-01T00:00:00.000Z"),
            test: { title: "آزمون" },
            testVersion: { versionNumber: 3 },
            result: {
              totalScore: 20,
              maximumScore: 30,
              finalizedAt: new Date("2026-04-01T00:00:00.000Z"),
              suggestedCourse: null,
            },
            approvalRequest: null,
          },
        ],
      },
    ]);

    const records = [];
    for await (const record of iterateUserExportRecords()) records.push(record);

    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      relevantAttemptCount: 2,
      latestAttempt: { result: { totalScore: 20, maximumScore: 30 } },
    });
    expect(mocks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: { id: "asc" },
        take: 500,
        select: expect.objectContaining({
          _count: {
            select: {
              placementAttempts: { where: { result: { isNot: null } } },
            },
          },
          placementAttempts: expect.objectContaining({
            where: { result: { isNot: null } },
            orderBy: [
              { result: { finalizedAt: "desc" } },
              { completedAt: "desc" },
              { id: "desc" },
            ],
            take: 1,
          }),
        }),
      }),
    );
  });
});
