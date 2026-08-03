import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { permissions, rolePermissionKeys, systemRoles } from "./seed-data.ts";

const connectionString = process.env.DATABASE_URL;
if (!connectionString)
  throw new Error("DATABASE_URL is required for database seeding.");

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

try {
  await prisma.$transaction(async (transaction) => {
    for (const role of systemRoles) {
      await transaction.role.upsert({
        where: { key: role.key },
        create: role,
        update: {},
      });
    }
    for (const permission of permissions) {
      await transaction.permission.upsert({
        where: { key: permission.key },
        create: permission,
        update: {},
      });
    }
    for (const [roleKey, permissionKeys] of Object.entries(
      rolePermissionKeys,
    )) {
      const role = await transaction.role.findUniqueOrThrow({
        where: { key: roleKey },
      });
      const rolePermissions = await transaction.permission.findMany({
        where: { key: { in: [...permissionKeys] } },
        select: { id: true },
      });
      await transaction.rolePermission.createMany({
        data: rolePermissions.map(({ id }) => ({
          roleId: role.id,
          permissionId: id,
        })),
        skipDuplicates: true,
      });
    }
  });
} finally {
  await prisma.$disconnect();
}
