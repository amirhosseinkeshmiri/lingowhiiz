import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const create = vi.fn();
  const update = vi.fn();
  const auditCreate = vi.fn();
  const findUnique = vi.fn();
  const mediaFindUnique = vi.fn();
  return {
    create,
    update,
    auditCreate,
    findUnique,
    mediaFindUnique,
    headers: vi.fn(),
    requirePermission: vi.fn(),
    revalidatePath: vi.fn(),
    transaction: vi.fn(async (callback) =>
      callback({
        courseLanguage: { create, update },
        mediaAsset: { findUnique: mediaFindUnique },
        auditLog: { create: auditCreate },
      }),
    ),
  };
});

vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/headers", () => ({ headers: mocks.headers }));
vi.mock("@/features/authorization/application/guards", () => ({
  requireAdminRoutePermission: mocks.requirePermission,
}));
vi.mock("@/server/database/prisma", () => ({
  getPrisma: () => ({
    courseLanguage: { findUnique: mocks.findUnique },
    $transaction: mocks.transaction,
  }),
}));
vi.mock("@/server/security/same-origin", () => ({
  assertSameOriginHeaders: vi.fn(),
}));

import { saveCourseLanguageAction } from "./language-actions";

function form(
  status = "INACTIVE",
  imagePath = "/images/langs/english.svg.webp",
) {
  const value = new FormData();
  value.set("id", "");
  value.set("title", "انگلیسی");
  value.set("slug", "english");
  value.set("imagePath", imagePath);
  value.set("imageSource", "SYSTEM");
  value.set("imageMediaAssetId", "");
  value.set("status", status);
  value.set("sortOrder", "10");
  return value;
}

describe("course language actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.headers.mockResolvedValue(
      new Headers({ origin: "https://test.local" }),
    );
    mocks.requirePermission.mockResolvedValue({ userId: "admin" });
    mocks.create.mockResolvedValue({ id: "language-id", slug: "english" });
    mocks.auditCreate.mockResolvedValue({ id: "audit-id" });
    mocks.mediaFindUnique.mockResolvedValue({
      status: "READY",
      mimeType: "image/webp",
    });
  });

  it("requires edit permission and audits an inactive language creation", async () => {
    await expect(
      saveCourseLanguageAction({ ok: false, message: "" }, form()),
    ).resolves.toEqual({ ok: true, message: "زبان دوره ذخیره شد." });
    expect(mocks.requirePermission).toHaveBeenCalledTimes(1);
    expect(mocks.requirePermission).toHaveBeenCalledWith("courses.edit");
    expect(mocks.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        slug: "english",
        imagePath: "/images/langs/english.svg.webp",
        isActive: false,
      }),
    });
    expect(mocks.auditCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: "catalog.course_language_created",
        entityType: "CourseLanguage",
      }),
    });
  });

  it("also requires publish permission before activating a language", async () => {
    await saveCourseLanguageAction({ ok: false, message: "" }, form("ACTIVE"));
    expect(mocks.requirePermission).toHaveBeenNthCalledWith(1, "courses.edit");
    expect(mocks.requirePermission).toHaveBeenNthCalledWith(
      2,
      "courses.publish",
    );
  });

  it("edits the requested language instead of creating a replacement", async () => {
    const value = form();
    value.set("id", "11111111-1111-4111-8111-111111111111");
    mocks.findUnique.mockResolvedValue({ isActive: false, slug: "old-slug" });
    mocks.update.mockResolvedValue({ id: "language-id", slug: "english" });

    await saveCourseLanguageAction({ ok: false, message: "" }, value);

    expect(mocks.update).toHaveBeenCalledWith({
      where: { id: "11111111-1111-4111-8111-111111111111" },
      data: expect.objectContaining({ slug: "english" }),
    });
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.auditCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: "catalog.course_language_edited",
      }),
    });
  });

  it("rejects an arbitrary image path before any database write", async () => {
    const result = await saveCourseLanguageAction(
      { ok: false, message: "" },
      form("INACTIVE", "https://example.com/flag.webp"),
    );
    expect(result.ok).toBe(false);
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("accepts only a READY uploaded image and clears the system path", async () => {
    const value = form();
    value.set("imageSource", "MEDIA");
    value.set("imagePath", "");
    value.set("imageMediaAssetId", "123e4567-e89b-42d3-a456-426614174000");
    await expect(
      saveCourseLanguageAction({ ok: false, message: "" }, value),
    ).resolves.toEqual({ ok: true, message: "زبان دوره ذخیره شد." });
    expect(mocks.requirePermission).toHaveBeenCalledWith("media.view");
    expect(mocks.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        imagePath: null,
        imageMediaAssetId: "123e4567-e89b-42d3-a456-426614174000",
      }),
    });
  });

  it("rejects a failed uploaded image", async () => {
    mocks.mediaFindUnique.mockResolvedValue({
      status: "ARCHIVED",
      mimeType: "image/webp",
    });
    const value = form();
    value.set("imageSource", "MEDIA");
    value.set("imagePath", "");
    value.set("imageMediaAssetId", "123e4567-e89b-42d3-a456-426614174000");
    expect(
      (await saveCourseLanguageAction({ ok: false, message: "" }, value)).ok,
    ).toBe(false);
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
