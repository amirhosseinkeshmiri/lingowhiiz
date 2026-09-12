import "server-only";

import type { Prisma } from "@prisma/client";

import { normalizeIranianMobile } from "@/features/auth/domain/phone";
import { getPrisma } from "@/server/database/prisma";
import { ConflictError, NotFoundError } from "@/server/errors/app-error";
import {
  expandPermissionDependencies,
  isPermissionKey,
  type PermissionKey,
} from "../domain/permissions";

const MANAGED_ROLE_PREFIX = "managed_access_";
const roleSelection = {
  id: true,
  key: true,
  label: true,
  permissions: {
    select: { permission: { select: { key: true } } },
  },
} satisfies Prisma.RoleSelect;

function managedRoleKey(userId: string) {
  return `${MANAGED_ROLE_PREFIX}${userId.replaceAll("-", "")}`;
}

function resolvedPermissions(
  roles: readonly {
    role: {
      permissions: readonly { permission: { key: string } }[];
    };
  }[],
) {
  const permissions = new Set<PermissionKey>();
  for (const { role } of roles)
    for (const { permission } of role.permissions)
      if (isPermissionKey(permission.key)) permissions.add(permission.key);
  return permissions;
}

export async function getAccessUsers({
  query,
  page,
  pageSize = 20,
}: {
  query: string;
  page: number;
  pageSize?: number;
}) {
  const q = query.trim().slice(0, 80);
  const canonicalPhone = normalizeIranianMobile(q);
  const where = q
    ? {
        OR: [
          ...(canonicalPhone ? [{ phoneNumber: canonicalPhone }] : []),
          {
            profile: {
              is: { firstName: { contains: q, mode: "insensitive" as const } },
            },
          },
          {
            profile: {
              is: { lastName: { contains: q, mode: "insensitive" as const } },
            },
          },
          {
            profile: {
              is: {
                displayName: { contains: q, mode: "insensitive" as const },
              },
            },
          },
        ],
      }
    : {};
  const safePage = Math.max(1, Math.floor(page));
  const prisma = getPrisma();
  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (safePage - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        phoneNumber: true,
        status: true,
        profile: {
          select: { firstName: true, lastName: true, displayName: true },
        },
        roles: { select: { role: { select: roleSelection } } },
      },
    }),
    prisma.user.count({ where }),
  ]);
  return {
    items: users.map((user) => ({
      ...user,
      permissionCount: resolvedPermissions(user.roles).size,
      hasAdminAccess: resolvedPermissions(user.roles).has("dashboard.view"),
    })),
    page: safePage,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
    total,
  };
}

export async function getAccessUser(userId: string) {
  const user = await getPrisma().user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      phoneNumber: true,
      status: true,
      profile: {
        select: { firstName: true, lastName: true, displayName: true },
      },
      roles: { select: { role: { select: roleSelection } } },
    },
  });
  if (!user) return null;
  const permissions = resolvedPermissions(user.roles);
  return {
    ...user,
    permissions: [...permissions],
    hasAdminAccess: permissions.has("dashboard.view"),
    isProtected: user.roles.some(
      ({ role }) => role.key === "super_administrator",
    ),
  };
}

export async function updateManagedUserAccess(
  tx: Prisma.TransactionClient,
  input: {
    actorUserId: string;
    targetUserId: string;
    adminEnabled: boolean;
    permissions: readonly PermissionKey[];
    requestId: string;
  },
) {
  if (input.actorUserId === input.targetUserId)
    throw new ConflictError(
      "برای جلوگیری از قفل‌شدن حساب، تغییر دسترسی خودتان از این بخش ممکن نیست.",
    );

  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${"authorization.access_management"}, 0))`;

  const target = await tx.user.findUnique({
    where: { id: input.targetUserId },
    select: {
      id: true,
      status: true,
      roles: { select: { role: { select: roleSelection } } },
    },
  });
  if (!target) throw new NotFoundError("کاربر انتخاب‌شده پیدا نشد.");
  if (target.roles.some(({ role }) => role.key === "super_administrator"))
    throw new ConflictError("دسترسی مدیر ارشد از این بخش قابل تغییر نیست.");
  if (input.adminEnabled && target.status !== "ACTIVE")
    throw new ConflictError("فقط حساب فعال می‌تواند دسترسی مدیریتی بگیرد.");

  const previousPermissions = resolvedPermissions(target.roles);
  const nextPermissions = input.adminEnabled
    ? expandPermissionDependencies(input.permissions)
    : new Set<PermissionKey>();
  if (
    previousPermissions.has("roles.manage") &&
    !nextPermissions.has("roles.manage")
  ) {
    const managerCount = await tx.user.count({
      where: {
        status: "ACTIVE",
        roles: {
          some: {
            role: {
              permissions: {
                some: { permission: { key: "roles.manage" } },
              },
            },
          },
        },
      },
    });
    if (managerCount <= 1)
      throw new ConflictError(
        "حداقل یک مدیر دارای دسترسی مدیریت دسترسی‌ها باید باقی بماند.",
      );
  }

  const administrativeRoleIds = target.roles
    .filter(({ role }) =>
      role.permissions.some(
        ({ permission }) => permission.key === "dashboard.view",
      ),
    )
    .map(({ role }) => role.id);
  if (administrativeRoleIds.length)
    await tx.userRole.deleteMany({
      where: {
        userId: target.id,
        roleId: { in: administrativeRoleIds },
      },
    });

  const customKey = managedRoleKey(target.id);
  let managedRoleId: string | null = null;
  if (input.adminEnabled) {
    const permissionRows = await tx.permission.findMany({
      where: { key: { in: [...nextPermissions] } },
      select: { id: true, key: true },
    });
    if (permissionRows.length !== nextPermissions.size)
      throw new ConflictError(
        "فهرست دسترسی‌های پایگاه داده همگام نیست؛ ابتدا داده‌های مرجع را به‌روزرسانی کنید.",
      );
    const role = await tx.role.upsert({
      where: { key: customKey },
      create: {
        key: customKey,
        label: "مدیر با دسترسی اختصاصی",
        description: "نقش اختصاصی ایجادشده از مدیریت دسترسی کاربران",
      },
      update: {
        label: "مدیر با دسترسی اختصاصی",
        description: "نقش اختصاصی ایجادشده از مدیریت دسترسی کاربران",
      },
      select: { id: true },
    });
    managedRoleId = role.id;
    await tx.rolePermission.deleteMany({ where: { roleId: role.id } });
    await tx.rolePermission.createMany({
      data: permissionRows.map(({ id }) => ({
        roleId: role.id,
        permissionId: id,
      })),
    });
    await tx.userRole.upsert({
      where: { userId_roleId: { userId: target.id, roleId: role.id } },
      create: { userId: target.id, roleId: role.id },
      update: {},
    });
  }

  const staleManagedRoles = target.roles.filter(
    ({ role }) =>
      role.key.startsWith(MANAGED_ROLE_PREFIX) && role.id !== managedRoleId,
  );
  if (staleManagedRoles.length)
    await tx.role.deleteMany({
      where: { id: { in: staleManagedRoles.map(({ role }) => role.id) } },
    });

  const addedPermissions = [...nextPermissions].filter(
    (permission) => !previousPermissions.has(permission),
  );
  const removedPermissions = [...previousPermissions].filter(
    (permission) => !nextPermissions.has(permission),
  );
  const previousAdminAccess = previousPermissions.has("dashboard.view");
  const action = !input.adminEnabled
    ? "authorization.admin_access_revoked"
    : !previousAdminAccess
      ? "authorization.admin_access_granted"
      : "authorization.admin_permissions_updated";
  await tx.auditLog.create({
    data: {
      actorUserId: input.actorUserId,
      requestId: input.requestId,
      action,
      entityType: "UserAccess",
      entityId: target.id,
      metadata: {
        targetUserId: target.id,
        previousAdminAccess,
        adminAccess: input.adminEnabled,
        previousRoleKeys: target.roles.map(({ role }) => role.key),
        managedRoleKey: input.adminEnabled ? customKey : null,
        addedPermissionKeys: addedPermissions,
        removedPermissionKeys: removedPermissions,
      },
    },
  });

  return {
    adminEnabled: input.adminEnabled,
    permissions: [...nextPermissions],
  };
}
