import "server-only";

import { getPrisma } from "@/server/database/prisma";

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
