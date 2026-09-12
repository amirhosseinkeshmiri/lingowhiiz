import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  headers: vi.fn(),
  requirePermission: vi.fn(),
  revalidatePath: vi.fn(),
  transaction: vi.fn(),
  updateManagedUserAccess: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/headers", () => ({ headers: mocks.headers }));
vi.mock("@/features/authorization/application/guards", () => ({
  requirePermission: mocks.requirePermission,
}));
vi.mock("@/server/database/prisma", () => ({
  getPrisma: () => ({ $transaction: mocks.transaction }),
}));
vi.mock("@/server/security/same-origin", () => ({
  assertSameOriginHeaders: vi.fn(),
}));
vi.mock("../infrastructure/access-management", () => ({
  updateManagedUserAccess: mocks.updateManagedUserAccess,
}));

import { saveUserAccessAction } from "./access-actions";

function accessForm(permission = "placement_requests.approve") {
  const form = new FormData();
  form.set("userId", "22222222-2222-4222-8222-222222222222");
  form.set("adminEnabled", "on");
  form.append("permissions", permission);
  return form;
}

describe("access management action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.headers.mockResolvedValue(new Headers());
    mocks.requirePermission.mockResolvedValue({
      userId: "11111111-1111-4111-8111-111111111111",
    });
    mocks.transaction.mockImplementation((callback) => callback({}));
    mocks.updateManagedUserAccess.mockResolvedValue({});
  });

  it("requires role-management authority and performs one transaction", async () => {
    await expect(
      saveUserAccessAction({ ok: false, message: "" }, accessForm()),
    ).resolves.toEqual({
      ok: true,
      message: "دسترسی‌ها با موفقیت به‌روزرسانی شد.",
    });

    expect(mocks.requirePermission).toHaveBeenCalledWith("roles.manage");
    expect(mocks.transaction).toHaveBeenCalledTimes(1);
    expect(mocks.updateManagedUserAccess).toHaveBeenCalledWith(
      {},
      expect.objectContaining({
        actorUserId: "11111111-1111-4111-8111-111111111111",
        targetUserId: "22222222-2222-4222-8222-222222222222",
        adminEnabled: true,
        permissions: ["placement_requests.approve"],
      }),
    );
  });

  it("rejects unknown permission keys before opening a transaction", async () => {
    const result = await saveUserAccessAction(
      { ok: false, message: "" },
      accessForm("payments.grant_everything"),
    );

    expect(result).toEqual({
      ok: false,
      message: "یک یا چند دسترسی انتخاب‌شده معتبر نیست.",
    });
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
});
