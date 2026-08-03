import "server-only";
import { normalizeDatabaseError } from "@/server/database/errors";
import { getPrisma } from "@/server/database/prisma";

export async function getAdminOverview() {
  const prisma = getPrisma();
  const now = new Date();
  const since = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  try {
    const [
      users,
      activeSessions,
      roles,
      permissions,
      successfulAuth,
      failedOtp,
      recentAudit,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.session.count({
        where: { revokedAt: null, expiresAt: { gt: now } },
      }),
      prisma.role.count(),
      prisma.permission.count(),
      prisma.auditLog.count({
        where: { action: "auth.completed", createdAt: { gte: since } },
      }),
      prisma.auditLog.count({
        where: {
          action: {
            in: ["auth.otp_verification_failed", "auth.otp_exhausted"],
          },
          createdAt: { gte: since },
        },
      }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 8,
        select: { id: true, action: true, entityType: true, createdAt: true },
      }),
    ]);
    return {
      metrics: {
        users,
        activeSessions,
        roles,
        permissions,
        successfulAuth,
        failedOtp,
      },
      recentAudit,
    };
  } catch (error) {
    throw normalizeDatabaseError(error);
  }
}

export async function getRoleSummary() {
  try {
    return await getPrisma().role.findMany({
      orderBy: { key: "asc" },
      select: {
        id: true,
        key: true,
        label: true,
        _count: { select: { users: true, permissions: true } },
      },
    });
  } catch (error) {
    throw normalizeDatabaseError(error);
  }
}

export async function getAuditPage(page: number, pageSize = 20) {
  const safePage = Math.max(1, Math.floor(page));
  try {
    const [items, total] = await Promise.all([
      getPrisma().auditLog.findMany({
        orderBy: { createdAt: "desc" },
        skip: (safePage - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          action: true,
          entityType: true,
          entityId: true,
          requestId: true,
          createdAt: true,
        },
      }),
      getPrisma().auditLog.count(),
    ]);
    return {
      items,
      page: safePage,
      pageSize,
      total,
      pageCount: Math.max(1, Math.ceil(total / pageSize)),
    };
  } catch (error) {
    throw normalizeDatabaseError(error);
  }
}
