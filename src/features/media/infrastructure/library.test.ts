import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  count: vi.fn(),
  findMany: vi.fn(),
  findUnique: vi.fn(),
  aggregate: vi.fn(),
  exists: vi.fn(),
  listKeys: vi.fn(),
}));

vi.mock("@/server/database/prisma", () => ({
  getPrisma: () => ({
    mediaAsset: {
      count: mocks.count,
      findMany: mocks.findMany,
      findUnique: mocks.findUnique,
      aggregate: mocks.aggregate,
    },
  }),
}));
vi.mock("./storage", () => ({
  getMediaStorage: () => ({
    exists: mocks.exists,
    listKeys: mocks.listKeys,
  }),
}));

import {
  getMediaAssetDetail,
  getMediaLibraryPage,
  scanMediaStorageOrphans,
} from "./library";

describe("media library queries", () => {
  beforeEach(() => vi.clearAllMocks());

  it("applies server-side pagination, search, filters, and sorting", async () => {
    mocks.count.mockResolvedValue(27);
    mocks.findMany.mockResolvedValue([]);
    mocks.aggregate.mockResolvedValue({
      _count: { _all: 40 },
      _sum: { fileSize: 12_345 },
    });

    const result = await getMediaLibraryPage({
      page: 2,
      q: "درس",
      status: "READY",
      type: "WEBP",
      usage: "UNUSED",
      sort: "size",
      view: "list",
    });

    expect(result).toMatchObject({
      total: 27,
      page: 2,
      pageCount: 2,
      storedCount: 40,
      storedBytes: 12_345,
    });
    expect(mocks.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 24,
        take: 24,
        orderBy: [{ fileSize: "desc" }, { id: "asc" }],
        where: {
          AND: expect.arrayContaining([
            { status: "READY" },
            { mimeType: "image/webp" },
            expect.objectContaining({ NOT: expect.any(Object) }),
          ]),
        },
      }),
    );
  });

  it("returns safe relational usage and a missing-file warning for one detail", async () => {
    mocks.exists.mockResolvedValue(false);
    mocks.findUnique.mockResolvedValue({
      id: "123e4567-e89b-42d3-a456-426614174000",
      storageKey: "images/2026/08/123e4567-e89b-42d3-a456-426614174000.webp",
      publicUrl:
        "/media/images/2026/08/123e4567-e89b-42d3-a456-426614174000.webp",
      fileName: "درس.webp",
      mimeType: "image/webp",
      fileSize: 100,
      width: 32,
      height: 32,
      altText: "درس",
      caption: null,
      isDecorative: false,
      status: "READY",
      createdAt: new Date(),
      updatedAt: new Date(),
      _count: {
        courseCovers: 1,
        instructorProfiles: 0,
        branchCovers: 0,
        galleryItems: 0,
        placementQuestions: 0,
        placementVersionQuestions: 0,
        courseLanguageImages: 0,
        campaignDesktopHeroes: 1,
        campaignMobileHeroes: 2,
      },
      courseCovers: [{ id: "course-1", title: "English A1" }],
      instructorProfiles: [],
      branchCovers: [],
      galleryItems: [],
      placementQuestions: [],
      placementVersionQuestions: [],
      courseLanguageImages: [],
    });

    const detail = await getMediaAssetDetail(
      "123e4567-e89b-42d3-a456-426614174000",
    );

    expect(detail).toMatchObject({
      fileExists: false,
      usage: [
        {
          type: "تصویر دوره",
          title: "English A1",
          href: "/admin/courses/course-1/edit",
        },
        { type: "تصویر دسکتاپ کمپین", href: "/admin/campaigns" },
        { type: "تصویر موبایل کمپین", href: "/admin/campaigns" },
      ],
    });
    expect(detail).not.toHaveProperty("courseCovers");
  });

  it("reports disk-only keys without deleting or importing them", async () => {
    const known = "123e4567-e89b-42d3-a456-426614174000.webp";
    const orphan = "223e4567-e89b-42d3-a456-426614174000.webp";
    mocks.listKeys.mockResolvedValue([known, orphan]);
    mocks.findMany.mockResolvedValue([{ storageKey: known }]);

    await expect(scanMediaStorageOrphans()).resolves.toEqual([orphan]);
  });
});
