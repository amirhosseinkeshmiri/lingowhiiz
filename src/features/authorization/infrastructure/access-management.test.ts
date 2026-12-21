import type { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  count: vi.fn(),
}));

vi.mock("@/server/database/prisma", () => ({
  getPrisma: () => ({
    user: { findMany: mocks.findMany, count: mocks.count },
  }),
}));

import { getAccessUsers, updateManagedUserAccess } from "./access-management";

const permission = (key: string) => ({ permission: { key } });
const assignment = (id: string, key: string, permissions: string[]) => ({
  role: {
    id,
    key,
    label: key,
    permissions: permissions.map(permission),
  },
});

function transaction(target: unknown, managerCount = 2) {
  return {
    $executeRaw: vi.fn().mockResolvedValue(1),
    user: {
      findUnique: vi.fn().mockResolvedValue(target),
      findFirst: vi.fn().mockResolvedValue(null),
      count: vi.fn().mockResolvedValue(managerCount),
    },
    userRole: {
      findFirst: vi.fn().mockResolvedValue(null),
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      upsert: vi.fn().mockResolvedValue({}),
    },
    permission: {
      findMany: vi.fn().mockImplementation(({ where }) =>
        where.key.in.map((key: string, index: number) => ({
          id: `permission-${index}`,
          key,
        })),
      ),
    },
    role: {
      upsert: vi.fn().mockResolvedValue({ id: "managed-role" }),
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    rolePermission: {
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      createMany: vi.fn().mockResolvedValue({ count: 3 }),
    },
    auditLog: { create: vi.fn().mockResolvedValue({}) },
  };
}

describe("access management persistence", () => {
  beforeEach(() => vi.clearAllMocks());

  it("normalizes a local phone search and keeps the query paginated", async () => {
    mocks.findMany.mockResolvedValue([]);
    mocks.count.mockResolvedValue(0);

    await getAccessUsers({ query: "09121234567", page: 2 });

    expect(mocks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 20,
        take: 20,
        where: expect.objectContaining({
          OR: expect.arrayContaining([{ phoneNumber: "+989121234567" }]),
        }),
      }),
    );
  });

  it("atomically promotes an existing user with required view dependencies", async () => {
    const tx = transaction({
      id: "22222222-2222-4222-8222-222222222222",
      status: "ACTIVE",
      roles: [assignment("student-role", "student", [])],
    });

    const result = await updateManagedUserAccess(
      tx as unknown as Prisma.TransactionClient,
      {
        actorUserId: "11111111-1111-4111-8111-111111111111",
        targetUserId: "22222222-2222-4222-8222-222222222222",
        adminEnabled: true,
        permissions: ["placement_requests.approve"],
        requestId: "request-id",
      },
    );

    expect(new Set(result.permissions)).toEqual(
      new Set([
        "dashboard.view",
        "placement_requests.view",
        "placement_requests.approve",
      ]),
    );
    expect(tx.rolePermission.createMany).toHaveBeenCalledTimes(1);
    expect(tx.userRole.upsert).toHaveBeenCalledWith({
      where: {
        userId_roleId: {
          userId: "22222222-2222-4222-8222-222222222222",
          roleId: "managed-role",
        },
      },
      create: {
        userId: "22222222-2222-4222-8222-222222222222",
        roleId: "managed-role",
      },
      update: {},
    });
    expect(tx.auditLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: "authorization.admin_access_granted",
        entityType: "UserAccess",
        metadata: expect.objectContaining({
          targetUserId: "22222222-2222-4222-8222-222222222222",
          addedPermissionKeys: expect.arrayContaining([
            "placement_requests.view",
            "placement_requests.approve",
          ]),
        }),
      }),
    });
  });

  it("rejects self-edit and preserves the final access manager", async () => {
    const targetId = "11111111-1111-4111-8111-111111111111";
    await expect(
      updateManagedUserAccess(
        transaction(null) as unknown as Prisma.TransactionClient,
        {
          actorUserId: targetId,
          targetUserId: targetId,
          adminEnabled: false,
          permissions: [],
          requestId: "request-id",
        },
      ),
    ).rejects.toThrow("قفل‌شدن حساب");

    const tx = transaction(
      {
        id: targetId,
        status: "ACTIVE",
        roles: [
          assignment("managed-role", "managed_access_target", [
            "dashboard.view",
            "roles.manage",
          ]),
        ],
      },
      1,
    );
    await expect(
      updateManagedUserAccess(tx as unknown as Prisma.TransactionClient, {
        actorUserId: "22222222-2222-4222-8222-222222222222",
        targetUserId: targetId,
        adminEnabled: false,
        permissions: [],
        requestId: "request-id",
      }),
    ).rejects.toThrow("حداقل یک مدیر");
    expect(tx.userRole.deleteMany).not.toHaveBeenCalled();
    expect(tx.auditLog.create).not.toHaveBeenCalled();
  });

  it("rejects protected or inactive targets before changing assignments", async () => {
    const protectedTx = transaction({
      id: "22222222-2222-4222-8222-222222222222",
      status: "ACTIVE",
      roles: [
        assignment("super-role", "super_administrator", [
          "dashboard.view",
          "roles.manage",
        ]),
      ],
    });
    await expect(
      updateManagedUserAccess(
        protectedTx as unknown as Prisma.TransactionClient,
        {
          actorUserId: "11111111-1111-4111-8111-111111111111",
          targetUserId: "22222222-2222-4222-8222-222222222222",
          adminEnabled: false,
          permissions: [],
          requestId: "request-id",
        },
      ),
    ).rejects.toThrow("مدیر ارشد");

    const inactiveTx = transaction({
      id: "33333333-3333-4333-8333-333333333333",
      status: "DISABLED",
      roles: [],
    });
    await expect(
      updateManagedUserAccess(
        inactiveTx as unknown as Prisma.TransactionClient,
        {
          actorUserId: "11111111-1111-4111-8111-111111111111",
          targetUserId: "33333333-3333-4333-8333-333333333333",
          adminEnabled: true,
          permissions: ["placement_attempts.view"],
          requestId: "request-id",
        },
      ),
    ).rejects.toThrow("فقط حساب فعال");
  });
});
