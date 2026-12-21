import {
  updateManagedUserAccess,
  getAccessUser,
} from "../infrastructure/access-management";
import { DevelopmentSmsProvider } from "@/features/auth/infrastructure/sms";
import { requestOtp, verifyOtp } from "@/features/auth/application/service";
import { roleKeys, roleRegistry } from "../domain/roles";
import { permissionKeys } from "../domain/permissions";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { assertDisposableTestDatabase } from "@/server/database/database-url";
import { getPrisma } from "@/server/database/prisma";
import { getUserPermissions } from "../infrastructure/permissions";
import { bootstrapSuperAdministrator } from "./bootstrap";
import {
  getAdminOverview,
  getAuditPage,
  getRoleSummary,
} from "./admin-queries";

const studentPhone = "+989141110001";
const bootstrapPhone = "+989141110002";
describe("authorization persistence", () => {
  beforeAll(async () => {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl)
      throw new Error(
        "DATABASE_URL is required for authorization integration tests.",
      );
    assertDisposableTestDatabase(databaseUrl);
    await getPrisma().user.deleteMany({
      where: { phoneNumber: { in: [studentPhone, bootstrapPhone] } },
    });
  });
  afterAll(async () => {
    await getPrisma().user.deleteMany({
      where: { phoneNumber: { in: [studentPhone, bootstrapPhone] } },
    });
    await getPrisma().$disconnect();
  });

  it("gives students no admin permission and applies role changes on the next resolution", async () => {
    const student = await getPrisma().user.create({
      data: { phoneNumber: studentPhone },
    });
    const studentRole = await getPrisma().role.findUniqueOrThrow({
      where: { key: "student" },
    });
    await getPrisma().userRole.create({
      data: { userId: student.id, roleId: studentRole.id },
    });
    expect([...(await getUserPermissions(student.id))]).toEqual([]);
    const support = await getPrisma().role.findUniqueOrThrow({
      where: { key: "support_agent" },
    });
    await getPrisma().userRole.create({
      data: { userId: student.id, roleId: support.id },
    });
    expect([...(await getUserPermissions(student.id))].sort()).toEqual([
      "contacts.update",
      "contacts.view",
      "dashboard.view",
    ]);
    await getPrisma().userRole.delete({
      where: { userId_roleId: { userId: student.id, roleId: support.id } },
    });
    expect([...(await getUserPermissions(student.id))]).toEqual([]);
  });

  it("deduplicates grants merged from multiple roles", async () => {
    const user = await getPrisma().user.findUniqueOrThrow({
      where: { phoneNumber: studentPhone },
    });
    const roles = await getPrisma().role.findMany({
      where: { key: { in: ["staff", "content_editor"] } },
    });
    await getPrisma().userRole.createMany({
      data: roles.map((role) => ({ userId: user.id, roleId: role.id })),
    });
    const permissions = [...(await getUserPermissions(user.id))];
    expect(
      permissions.filter((permission) => permission === "dashboard.view"),
    ).toHaveLength(1);
    expect(permissions).toContain("content.edit");
  });

  it("queries bounded truthful dashboard, role, and redacted audit data", async () => {
    const overview = await getAdminOverview();
    expect(overview.metrics.roles).toBe(roleKeys.length);
    expect(overview.metrics.permissions).toBe(permissionKeys.length);
    expect(overview.recentAudit.length).toBeLessThanOrEqual(8);
    const roles = await getRoleSummary();
    expect(roles).toHaveLength(roleKeys.length);
    const audit = await getAuditPage(1);
    expect(audit.items.length).toBeLessThanOrEqual(20);
    if (audit.items[0]) expect(audit.items[0]).not.toHaveProperty("metadata");
  });

  it("bootstraps only an existing user, idempotently, with audits", async () => {
    await expect(
      bootstrapSuperAdministrator(getPrisma(), {
        phoneNumber: "+989141119999",
        environment: "test",
      }),
    ).rejects.toThrow("does not exist");
    const user = await getPrisma().user.create({
      data: { phoneNumber: bootstrapPhone },
    });
    await expect(
      bootstrapSuperAdministrator(getPrisma(), {
        phoneNumber: bootstrapPhone,
        environment: "test",
      }),
    ).resolves.toMatchObject({ alreadyAssigned: false });
    await expect(
      bootstrapSuperAdministrator(getPrisma(), {
        phoneNumber: bootstrapPhone,
        environment: "test",
      }),
    ).resolves.toMatchObject({ alreadyAssigned: true });
    const permissions = await getUserPermissions(user.id);
    expect(permissions).toEqual(
      new Set(roleRegistry.super_administrator.permissions),
    );
    expect(
      await getPrisma().userRole.count({
        where: { userId: user.id, role: { key: "super_administrator" } },
      }),
    ).toBe(1);
    expect(
      await getPrisma().auditLog.count({
        where: {
          actorUserId: user.id,
          action: {
            in: [
              "authorization.super_admin_bootstrapped",
              "authorization.super_admin_assignment_present",
            ],
          },
        },
      }),
    ).toBe(2);
  });
  it("reserves senior management for owners and preserves protection after custom edits", async () => {
    const db = getPrisma();
    const owner = await db.user.findUniqueOrThrow({
      where: { phoneNumber: studentPhone },
    });
    const senior = await db.user.findUniqueOrThrow({
      where: { phoneNumber: bootstrapPhone },
    });
    await db.userRole.create({
      data: {
        user: { connect: { id: owner.id } },
        role: { connect: { key: "platform_owner" } },
      },
    });
    expect(await getUserPermissions(owner.id)).toEqual(new Set(permissionKeys));
    let code = "";
    const input = {
      phoneNumber: studentPhone,
      networkIdentity: "owner-login",
      requestId: "fresh-owner-login",
    };
    for (let i = 0; i < 2; i++) {
      await requestOtp({
        ...input,
        smsProvider: new DevelopmentSmsProvider(true, (value) => {
          code = value;
        }),
      });
      const signedIn = await verifyOtp({ ...input, code });
      expect(signedIn.created).toBe(false);
      expect(await getUserPermissions(signedIn.user.id)).toEqual(
        new Set(permissionKeys),
      );
    }
    await db.otpChallenge.deleteMany({ where: { phoneNumber: studentPhone } });
    const manage = (
      actorUserId: string,
      targetUserId: string,
      adminEnabled: boolean,
    ) =>
      db.$transaction((tx) =>
        updateManagedUserAccess(tx, {
          actorUserId,
          targetUserId,
          adminEnabled,
          permissions: ["campaigns.manage"],
          requestId: "owner-test",
        }),
      );
    await expect(manage(senior.id, owner.id, false)).rejects.toThrow("مالک");
    expect((await getAccessUser(senior.id, owner.id))?.isProtected).toBe(false);
    await manage(owner.id, senior.id, true);
    expect(await getUserPermissions(senior.id)).toEqual(
      new Set(["dashboard.view", "campaigns.view", "campaigns.manage"]),
    );
    expect((await getAccessUser(senior.id, senior.id))?.isProtected).toBe(true);
    await manage(owner.id, senior.id, false);
    expect((await getUserPermissions(senior.id)).size).toBe(0);
    expect(
      await db.auditLog.count({
        where: {
          actorUserId: owner.id,
          entityId: senior.id,
          action: "authorization.admin_access_revoked",
        },
      }),
    ).toBe(1);
  });
});
