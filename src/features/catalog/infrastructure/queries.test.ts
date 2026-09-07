import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  languageFindMany: vi.fn(),
  languageFindFirst: vi.fn(),
  courseFindMany: vi.fn(),
  courseCount: vi.fn(),
  categoryFindMany: vi.fn(),
}));

vi.mock("@/server/database/prisma", () => ({
  getPrisma: () => ({
    courseLanguage: {
      findMany: mocks.languageFindMany,
      findFirst: mocks.languageFindFirst,
    },
    course: {
      findMany: mocks.courseFindMany,
      count: mocks.courseCount,
    },
    courseCategory: { findMany: mocks.categoryFindMany },
  }),
}));

import {
  getPublicCourseLanguage,
  listPublicCourseLanguages,
  listPublishedCoursesByLanguage,
} from "./queries";

describe("language-first public catalog queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.languageFindMany.mockResolvedValue([]);
    mocks.languageFindFirst.mockResolvedValue(null);
    mocks.courseFindMany.mockResolvedValue([]);
    mocks.courseCount.mockResolvedValue(0);
    mocks.categoryFindMany.mockResolvedValue([]);
  });

  it("lists only active languages with published course counts", async () => {
    await listPublicCourseLanguages();
    expect(mocks.languageFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { isActive: true },
        select: expect.objectContaining({
          _count: {
            select: { courses: { where: { status: "PUBLISHED" } } },
          },
        }),
      }),
    );
  });

  it("does not resolve an inactive language route", async () => {
    await getPublicCourseLanguage("german");
    expect(mocks.languageFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { slug: "german", isActive: true } }),
    );
  });

  it("scopes courses, category options, and levels to one language", async () => {
    await listPublishedCoursesByLanguage("language-id", {
      page: 1,
      q: "",
      category: "kids",
      mode: "",
      level: "",
      sort: "newest",
    });
    expect(mocks.courseFindMany).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: expect.objectContaining({
          languageId: "language-id",
          status: "PUBLISHED",
          category: { slug: "kids", status: "PUBLISHED" },
        }),
      }),
    );
    expect(mocks.courseCount).toHaveBeenCalledWith({
      where: expect.objectContaining({
        languageId: "language-id",
        status: "PUBLISHED",
        category: { slug: "kids", status: "PUBLISHED" },
      }),
    });
    expect(mocks.categoryFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          courses: {
            some: { languageId: "language-id", status: "PUBLISHED" },
          },
        }),
      }),
    );
    expect(mocks.courseFindMany).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: expect.objectContaining({
          languageId: "language-id",
          status: "PUBLISHED",
        }),
      }),
    );
  });
});
