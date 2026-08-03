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
    expect(overview.metrics.roles).toBe(7);
    expect(overview.metrics.permissions).toBe(34);
    expect(overview.recentAudit.length).toBeLessThanOrEqual(8);
    const roles = await getRoleSummary();
    expect(roles).toHaveLength(7);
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
    expect(permissions.size).toBe(34);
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
});
