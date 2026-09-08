import "server-only";

import type { Prisma } from "@prisma/client";

import { getPrisma } from "@/server/database/prisma";

import type { UserExportSource } from "../domain/user-export";

const USER_EXPORT_BATCH_SIZE = 500;
const reportableAttemptWhere = {
  result: { isNot: null },
} satisfies Prisma.PlacementAttemptWhereInput;

export async function getAdminUsers() {
  return getPrisma().user.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      phoneNumber: true,
      status: true,
      createdAt: true,
      profile: {
        select: { firstName: true, lastName: true, displayName: true },
      },
      roles: { select: { role: { select: { label: true } } } },
    },
  });
}

export async function* iterateUserExportRecords(): AsyncGenerator<UserExportSource> {
  let cursor: string | undefined;
  for (;;) {
    const users = await getPrisma().user.findMany({
      orderBy: { id: "asc" },
      take: USER_EXPORT_BATCH_SIZE,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      select: {
        id: true,
        phoneNumber: true,
        status: true,
        createdAt: true,
        profile: {
          select: {
            firstName: true,
            lastName: true,
            displayName: true,
            updatedAt: true,
          },
        },
        roles: { select: { role: { select: { label: true } } } },
        _count: {
          select: { placementAttempts: { where: reportableAttemptWhere } },
        },
        placementAttempts: {
          where: reportableAttemptWhere,
          orderBy: [
            { result: { finalizedAt: "desc" } },
            { completedAt: "desc" },
            { id: "desc" },
          ],
          take: 1,
          select: {
            completedAt: true,
            test: { select: { title: true } },
            testVersion: { select: { versionNumber: true } },
            result: {
              select: {
                totalScore: true,
                maximumScore: true,
                finalizedAt: true,
                suggestedCourse: {
                  select: {
                    title: true,
                    courseLanguage: { select: { title: true } },
                    category: { select: { title: true } },
                  },
                },
              },
            },
            approvalRequest: { select: { status: true } },
          },
        },
      },
    });
    for (const user of users) {
      const { _count, placementAttempts, ...account } = user;
      const latestAttempt = placementAttempts[0];
      if (!latestAttempt?.result) {
        yield {
          ...account,
          relevantAttemptCount: _count.placementAttempts,
          latestAttempt: null,
        };
        continue;
      }
      yield {
        ...account,
        relevantAttemptCount: _count.placementAttempts,
        latestAttempt: { ...latestAttempt, result: latestAttempt.result },
      };
    }
    if (users.length < USER_EXPORT_BATCH_SIZE) break;
    cursor = users.at(-1)!.id;
  }
}
