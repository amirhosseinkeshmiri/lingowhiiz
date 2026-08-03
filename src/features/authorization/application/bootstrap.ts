import type { PrismaClient } from "@prisma/client";

export async function bootstrapSuperAdministrator(
  prisma: PrismaClient,
  input: { phoneNumber: string; environment: string },
) {
  return prisma.$transaction(async (transaction) => {
    const user = await transaction.user.findUnique({
      where: { phoneNumber: input.phoneNumber },
      select: { id: true },
    });
    if (!user)
      throw new Error(
        "The target user does not exist; complete OTP login first.",
      );
    const role = await transaction.role.findUnique({
      where: { key: "super_administrator" },
      select: { id: true },
    });
    if (!role)
      throw new Error(
        "The super-administrator reference role is missing; run the reviewed seed first.",
      );
    const existing = await transaction.userRole.findUnique({
      where: { userId_roleId: { userId: user.id, roleId: role.id } },
    });
    if (!existing)
      await transaction.userRole.create({
        data: { userId: user.id, roleId: role.id },
      });
    await transaction.auditLog.create({
      data: {
        actorUserId: user.id,
        action: existing
          ? "authorization.super_admin_assignment_present"
          : "authorization.super_admin_bootstrapped",
        entityType: "User",
        entityId: user.id,
        metadata: { source: "owner_cli", environment: input.environment },
      },
    });
    return { alreadyAssigned: Boolean(existing), userId: user.id };
  });
}
