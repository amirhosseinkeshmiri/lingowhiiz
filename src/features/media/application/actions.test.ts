import { beforeEach, describe, expect, it, vi } from "vitest";

import { PermissionDeniedError } from "@/server/errors/app-error";

const mocks = vi.hoisted(() => ({
  headers: vi.fn(),
  revalidatePath: vi.fn(),
  requireAdminRoutePermission: vi.fn(),
  assertSameOriginHeaders: vi.fn(),
  transaction: vi.fn(),
  mediaFindUnique: vi.fn(),
  mediaDelete: vi.fn(),
  auditCreate: vi.fn(),
  storageDelete: vi.fn(),
}));

vi.mock("next/headers", () => ({ headers: mocks.headers }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/features/authorization/application/guards", () => ({
  requireAdminRoutePermission: mocks.requireAdminRoutePermission,
}));
vi.mock("@/server/security/same-origin", () => ({
  assertSameOriginHeaders: mocks.assertSameOriginHeaders,
}));
vi.mock("@/server/database/prisma", () => ({
  getPrisma: () => ({
    $transaction: mocks.transaction,
    auditLog: { create: mocks.auditCreate },
  }),
}));
vi.mock("../infrastructure/storage", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../infrastructure/storage")>();
  return {
    ...actual,
    getMediaStorage: () => ({ delete: mocks.storageDelete }),
  };
});

import { bulkDeleteMediaAction, deleteMediaAction } from "./actions";

const zeroReferences = {
  courseCovers: 0,
  instructorProfiles: 0,
  branchCovers: 0,
  galleryItems: 0,
  placementQuestions: 0,
  placementVersionQuestions: 0,
};

function formWith(...ids: string[]) {
  const form = new FormData();
  for (const id of ids) form.append("assetIds", id);
  if (ids[0]) form.set("id", ids[0]);
  return form;
}

describe("media deletion actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.headers.mockResolvedValue(
      new Headers({ origin: "https://example.test" }),
    );
    mocks.requireAdminRoutePermission.mockResolvedValue({ userId: "admin-1" });
    mocks.storageDelete.mockResolvedValue(undefined);
    mocks.auditCreate.mockResolvedValue({});
    mocks.transaction.mockImplementation(async (callback) =>
      callback({
        mediaAsset: {
          findUnique: mocks.mediaFindUnique,
          delete: mocks.mediaDelete,
        },
        auditLog: { create: mocks.auditCreate },
      }),
    );
  });

  it("deletes an unused database record before removing its stored file", async () => {
    const id = "123e4567-e89b-42d3-a456-426614174000";
    mocks.mediaFindUnique.mockResolvedValue({
      storageKey: "123e4567-e89b-42d3-a456-426614174000.webp",
      mimeType: "image/webp",
      fileSize: 100,
      _count: zeroReferences,
    });
    const order: string[] = [];
    mocks.mediaDelete.mockImplementation(async () => order.push("database"));
    mocks.storageDelete.mockImplementation(async () => order.push("storage"));

    await expect(
      deleteMediaAction({ ok: false, message: "" }, formWith(id)),
    ).resolves.toMatchObject({ ok: true, message: "رسانه حذف شد." });
    expect(order).toEqual(["database", "storage"]);
    expect(mocks.requireAdminRoutePermission).toHaveBeenCalledWith(
      "media.delete",
    );
    expect(mocks.assertSameOriginHeaders).toHaveBeenCalledOnce();
  });

  it.each([
    "courseCovers",
    "instructorProfiles",
    "campaignDesktopHeroes",
    "campaignMobileHeroes",
  ])("blocks deletion when %s references the asset", async (relation) => {
    const id = "123e4567-e89b-42d3-a456-426614174000";
    mocks.mediaFindUnique.mockResolvedValue({
      storageKey: "123e4567-e89b-42d3-a456-426614174000.webp",
      mimeType: "image/webp",
      fileSize: 100,
      _count: { ...zeroReferences, [relation]: 1 },
    });

    await expect(
      deleteMediaAction({ ok: false, message: "" }, formWith(id)),
    ).resolves.toMatchObject({
      ok: false,
      message: "این فایل در بخش‌های دیگری از سایت استفاده شده و قابل حذف نیست.",
    });
    expect(mocks.mediaDelete).not.toHaveBeenCalled();
    expect(mocks.storageDelete).not.toHaveBeenCalled();
    expect(mocks.mediaFindUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          _count: { select: expect.objectContaining({ [relation]: true }) },
        }),
      }),
    );
  });

  it("bulk-deletes unused files and skips referenced files", async () => {
    const unused = "123e4567-e89b-42d3-a456-426614174000";
    const used = "223e4567-e89b-42d3-a456-426614174000";
    mocks.mediaFindUnique
      .mockResolvedValueOnce({
        storageKey: `${unused}.png`,
        mimeType: "image/png",
        fileSize: 100,
        _count: zeroReferences,
      })
      .mockResolvedValueOnce({
        storageKey: `${used}.png`,
        mimeType: "image/png",
        fileSize: 100,
        _count: { ...zeroReferences, courseCovers: 1 },
      });

    await expect(
      bulkDeleteMediaAction({ ok: false, message: "" }, formWith(unused, used)),
    ).resolves.toMatchObject({
      ok: true,
      message:
        "1 فایل حذف شد؛ 1 فایلِ در حال استفاده رد شد؛ 0 فایل پیش‌تر حذف شده بود.",
    });
    expect(mocks.mediaDelete).toHaveBeenCalledOnce();
    expect(mocks.storageDelete).toHaveBeenCalledOnce();
  });

  it("keeps direct mutation calls protected", async () => {
    mocks.requireAdminRoutePermission.mockRejectedValue(
      new PermissionDeniedError(),
    );

    await expect(
      deleteMediaAction(
        { ok: false, message: "" },
        formWith("123e4567-e89b-42d3-a456-426614174000"),
      ),
    ).resolves.toMatchObject({ ok: false });
    expect(mocks.transaction).not.toHaveBeenCalled();
    expect(mocks.storageDelete).not.toHaveBeenCalled();
  });
});
