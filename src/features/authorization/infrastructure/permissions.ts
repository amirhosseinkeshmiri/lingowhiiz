import "server-only";
import { normalizeDatabaseError } from "@/server/database/errors";
import { getPrisma } from "@/server/database/prisma";
import { isPermissionKey, type PermissionKey } from "../domain/permissions";

export async function getUserPermissions(
  userId: string,
): Promise<ReadonlySet<PermissionKey>> {
  try {
    const assignments = await getPrisma().userRole.findMany({
      where: { userId },
      select: {
        role: {
          select: {
            permissions: {
              select: { permission: { select: { key: true } } },
            },
          },
        },
      },
    });
    const resolved = new Set<PermissionKey>();
    for (const assignment of assignments) {
      for (const grant of assignment.role.permissions) {
        if (isPermissionKey(grant.permission.key))
          resolved.add(grant.permission.key);
      }
    }
    return resolved;
  } catch (error) {
    throw normalizeDatabaseError(error);
  }
}
