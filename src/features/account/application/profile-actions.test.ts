import { beforeEach, describe, expect, it, vi } from "vitest";

import { UnauthorizedError } from "@/server/errors/app-error";

const mocks = vi.hoisted(() => {
  const profileUpsert = vi.fn();
  const auditCreate = vi.fn();
  return {
    profileUpsert,
    auditCreate,
    requireApiUser: vi.fn(),
    revalidatePath: vi.fn(),
    headers: vi.fn(),
    assertSameOriginHeaders: vi.fn(),
    getPrisma: vi.fn(() => ({
      $transaction: async (
        callback: (transaction: {
          userProfile: { upsert: typeof profileUpsert };
          auditLog: { create: typeof auditCreate };
        }) => unknown,
      ) =>
        callback({
          userProfile: { upsert: profileUpsert },
          auditLog: { create: auditCreate },
        }),
    })),
  };
});

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/headers", () => ({ headers: mocks.headers }));
vi.mock("@/features/auth/application/session", () => ({
  requireApiUser: mocks.requireApiUser,
}));
vi.mock("@/server/database/prisma", () => ({ getPrisma: mocks.getPrisma }));
vi.mock("@/server/security/same-origin", () => ({
  assertSameOriginHeaders: mocks.assertSameOriginHeaders,
}));

import { initialProfileActionState } from "./profile-action-state";
import { updateLearnerProfileAction } from "./profile-actions";

describe("learner profile action authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireApiUser.mockResolvedValue({
      id: "session-id",
      user: { id: "session-user" },
    });
    mocks.headers.mockResolvedValue(
      new Headers({ origin: "https://lingowhiiz.example" }),
    );
    mocks.profileUpsert.mockResolvedValue({ id: "profile-id" });
    mocks.auditCreate.mockResolvedValue({ id: "audit-id" });
  });

  it("updates only the authenticated user's first and last name", async () => {
    const form = new FormData();
    form.set("firstName", "امیر");
    form.set("lastName", "کشمیری");
    form.set("userId", "another-user");
    form.set("phoneNumber", "+989121234567");
    form.set("role", "super_administrator");
    form.set("permissions", "roles.manage");

    await expect(
      updateLearnerProfileAction(initialProfileActionState, form),
    ).resolves.toEqual({
      ok: true,
      message: "اطلاعات حساب ذخیره شد.",
    });
    expect(mocks.profileUpsert).toHaveBeenCalledWith({
      where: { userId: "session-user" },
      create: {
        userId: "session-user",
        firstName: "امیر",
        lastName: "کشمیری",
      },
      update: { firstName: "امیر", lastName: "کشمیری" },
      select: { id: true },
    });
    expect(JSON.stringify(mocks.profileUpsert.mock.calls)).not.toContain(
      "another-user",
    );
    expect(JSON.stringify(mocks.profileUpsert.mock.calls)).not.toContain(
      "+989121234567",
    );
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("does not write when the session is no longer authenticated", async () => {
    mocks.requireApiUser.mockRejectedValue(
      new UnauthorizedError("ورود به حساب لازم است."),
    );
    const form = new FormData();
    form.set("firstName", "امیر");
    form.set("lastName", "کشمیری");

    await expect(
      updateLearnerProfileAction(initialProfileActionState, form),
    ).resolves.toEqual({
      ok: false,
      message: "ورود به حساب لازم است.",
    });
    expect(mocks.profileUpsert).not.toHaveBeenCalled();
  });
});
