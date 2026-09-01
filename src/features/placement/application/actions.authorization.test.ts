import { beforeEach, describe, expect, it, vi } from "vitest";

import { PermissionDeniedError } from "@/server/errors/app-error";

const mocks = vi.hoisted(() => ({
  headers: vi.fn(),
  requirePermission: vi.fn(),
  assertSameOriginHeaders: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ headers: mocks.headers }));
vi.mock("@/features/authorization/application/guards", () => ({
  requirePermission: mocks.requirePermission,
}));
vi.mock("@/server/database/prisma", () => ({ getPrisma: vi.fn() }));
vi.mock("@/server/security/same-origin", () => ({
  assertSameOriginHeaders: mocks.assertSameOriginHeaders,
}));

import { savePlacementTestAction } from "./actions";

function invalidEditForm() {
  const form = new FormData();
  form.set("id", "11111111-1111-4111-8111-111111111111");
  form.set("intent", "save");
  form.set("updatedAt", "");
  form.set("title", "آزمون");
  form.set("maximumScore", "30");
  form.set("courses", "null");
  form.set("questions", "[]");
  return form;
}

describe("placement test action authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.headers.mockResolvedValue(
      new Headers({ origin: "https://lingowhiiz.example" }),
    );
  });

  it("uses placement edit permission without requesting course permissions", async () => {
    mocks.requirePermission.mockResolvedValue({
      userId: "placement-manager",
      permissions: new Set(["placement_tests.edit"]),
    });

    const result = await savePlacementTestAction(
      { ok: false, message: "" },
      invalidEditForm(),
    );

    expect(result.ok).toBe(false);
    expect(mocks.requirePermission).toHaveBeenCalledTimes(1);
    expect(mocks.requirePermission).toHaveBeenCalledWith(
      "placement_tests.edit",
    );
    expect(mocks.requirePermission).not.toHaveBeenCalledWith("courses.edit");
    expect(mocks.requirePermission).not.toHaveBeenCalledWith("courses.view");
  });

  it("keeps the edit action forbidden without placement edit permission", async () => {
    mocks.requirePermission.mockRejectedValue(new PermissionDeniedError());

    await expect(
      savePlacementTestAction({ ok: false, message: "" }, invalidEditForm()),
    ).resolves.toMatchObject({
      ok: false,
      message: "شما اجازه انجام این عملیات را ندارید.",
    });
  });
});
