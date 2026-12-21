import { permissionKeys } from "@/features/authorization/domain/permissions";
import { randomUUID } from "node:crypto";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { assertDisposableTestDatabase } from "./database-url";
import { normalizeDatabaseError } from "./errors";
import { getPrisma } from "./prisma";
import { withDatabaseTransaction } from "./transaction";

const databaseUrl = process.env.DATABASE_URL;
const testPhone = "+989000000001";

describe("PostgreSQL foundation", () => {
  beforeAll(async () => {
    if (!databaseUrl)
      throw new Error(
        "DATABASE_URL is required for database integration tests.",
      );
    assertDisposableTestDatabase(databaseUrl);
    await getPrisma().user.deleteMany({ where: { phoneNumber: testPhone } });
  });

  afterAll(async () => {
    await getPrisma().user.deleteMany({ where: { phoneNumber: testPhone } });
    await getPrisma().$disconnect();
  });

  it("queries the migrated schema and enforces unique phone numbers", async () => {
    expect(getPrisma()).toBe(getPrisma());
    await getPrisma().user.create({ data: { phoneNumber: testPhone } });
    await expect(
      getPrisma().user.create({ data: { phoneNumber: testPhone } }),
    ).rejects.toSatisfy(
      (error: unknown) =>
        normalizeDatabaseError(error).code === "DATABASE_CONFLICT",
    );
  });

  it("enforces foreign keys and composite role uniqueness", async () => {
    const user = await getPrisma().user.findUniqueOrThrow({
      where: { phoneNumber: testPhone },
    });
    const role = await getPrisma().role.findUniqueOrThrow({
      where: { key: "student" },
    });
    await expect(
      getPrisma().userRole.create({
        data: { userId: randomUUID(), roleId: role.id },
      }),
    ).rejects.toSatisfy(
      (error: unknown) =>
        normalizeDatabaseError(error).code === "DATABASE_REFERENCE_ERROR",
    );
    await getPrisma().userRole.create({
      data: { userId: user.id, roleId: role.id },
    });
    await expect(
      getPrisma().userRole.create({
        data: { userId: user.id, roleId: role.id },
      }),
    ).rejects.toSatisfy(
      (error: unknown) =>
        normalizeDatabaseError(error).code === "DATABASE_CONFLICT",
    );
  });

  it("executes application-owned interactive transactions", async () => {
    await expect(
      withDatabaseTransaction(async (transaction) =>
        transaction.permission.count(),
      ),
    ).resolves.toBe(permissionKeys.length);
  });
});
