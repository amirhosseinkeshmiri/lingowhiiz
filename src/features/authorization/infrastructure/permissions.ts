import "server-only";
import { normalizeDatabaseError } from "@/server/database/errors";
import { getPrisma } from "@/server/database/prisma";
import {
  permissionKeys,
  isPermissionKey,
  type PermissionKey,
} from "../domain/permissions";

export function resolvedPermissions(
  roles: readonly {
    role: {
      key: string;
      permissions: readonly { permission: { key: string } }[];
    };
  }[],
) {
  if (roles.some(({ role }) => role.key === "platform_owner"))
    return new Set<PermissionKey>(permissionKeys);
  const permissions = new Set<PermissionKey>();
  for (const { role } of roles)
    for (const { permission } of role.permissions)
      if (isPermissionKey(permission.key)) permissions.add(permission.key);
  return permissions;
}

export async function getUserPermissions(
  userId: string,
): Promise<ReadonlySet<PermissionKey>> {
  try {
    const assignments = await getPrisma().userRole.findMany({
      where: { userId },
      select: {
        role: {
          select: {
            key: true,
            permissions: {
              select: { permission: { select: { key: true } } },
            },
          },
        },
      },
    });
    return resolvedPermissions(assignments);
  } catch (error) {
    throw normalizeDatabaseError(error);
  }
}
