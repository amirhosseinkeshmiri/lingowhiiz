import "server-only";

import type { CourseMode, Prisma, PublicationStatus } from "@prisma/client";

import { getPrisma } from "@/server/database/prisma";

import { courseCardSummary } from "../domain/course-rich-text";

const PAGE_SIZE = 12;

export type CourseFilters = {
  page: number;
  q: string;
  status: "ALL" | PublicationStatus;
  category: string;
  mode: "" | CourseMode;
  sort: "newest" | "oldest" | "title";
};
export async function getAdminCourses(filters: CourseFilters) {
  const where: Prisma.CourseWhereInput = {
    ...(filters.q
      ? {
          OR: [
            { title: { contains: filters.q, mode: "insensitive" } },
            { slug: { contains: filters.q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(filters.status !== "ALL" ? { status: filters.status } : {}),
    ...(filters.category ? { category: { slug: filters.category } } : {}),
    ...(filters.mode ? { modes: { some: { mode: filters.mode } } } : {}),
  };
  const orderBy: Prisma.CourseOrderByWithRelationInput =
    filters.sort === "title"
      ? { title: "asc" }
      : { createdAt: filters.sort === "oldest" ? "asc" : "desc" };
  const [items, total] = await Promise.all([
    getPrisma().course.findMany({
      where,
      orderBy,
      skip: (filters.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        featured: true,
        updatedAt: true,
        courseLanguage: { select: { title: true } },
        category: { select: { title: true } },
        modes: { select: { mode: true } },
        _count: { select: { instructors: true, schedules: true } },
      },
    }),
    getPrisma().course.count({ where }),
  ]);
  return {
    items,
    total,
    page: filters.page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getCourseEditorOptions(courseId?: string) {
  const [languages, categories, media] = await Promise.all([
    getPrisma().courseLanguage.findMany({
      where: courseId
        ? {
            OR: [{ isActive: true }, { courses: { some: { id: courseId } } }],
          }
        : { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      select: { id: true, title: true, slug: true, isActive: true },
    }),
    getPrisma().courseCategory.findMany({
      where: courseId
        ? {
            OR: [
              { status: { not: "ARCHIVED" } },
              { courses: { some: { id: courseId } } },
            ],
          }
        : { status: { not: "ARCHIVED" } },
      orderBy: { sortOrder: "asc" },
      select: { id: true, title: true, slug: true, status: true },
    }),
    getPrisma().mediaAsset.findMany({
      where: {
        mimeType: { startsWith: "image/" },
        ...(courseId
          ? {
              OR: [
                { status: "READY" as const },
                { courseCovers: { some: { id: courseId } } },
              ],
            }
          : { status: "READY" as const }),
      },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        fileName: true,
        altText: true,
        publicUrl: true,
        status: true,
      },
    }),
  ]);
  return { languages, categories, media };
}

export async function getCourseForEdit(id: string) {
  return getPrisma().course.findUnique({
    where: { id },
  });
}

export type PublicCourseFilters = {
  page: number;
  q: string;
  category: string;
  mode: "" | CourseMode;
  level: string;
  sort: "newest" | "title";
};
async function queryPublicCourses(
  filters: PublicCourseFilters,
  scope: Prisma.CourseWhereInput = {},
) {
  const where: Prisma.CourseWhereInput = {
    ...scope,
    status: "PUBLISHED",
    ...(filters.q
      ? {
          OR: [
            { title: { contains: filters.q, mode: "insensitive" } },
            { shortDescription: { contains: filters.q, mode: "insensitive" } },
            { language: { contains: filters.q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(filters.category
      ? { category: { slug: filters.category, status: "PUBLISHED" } }
      : {}),
    ...(filters.mode ? { modes: { some: { mode: filters.mode } } } : {}),
    ...(filters.level ? { level: filters.level } : {}),
  };
  const [items, total, categories, levels] = await Promise.all([
    getPrisma().course.findMany({
      where,
      orderBy:
        filters.sort === "title" ? { title: "asc" } : { publishedAt: "desc" },
      skip: (filters.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        title: true,
        slug: true,
        shortDescription: true,
        fullDescription: true,
        descriptionDocument: true,
        level: true,
        pricingType: true,
        priceRial: true,
        priceMinor: true,
        discountPriceMinor: true,
        currency: true,
        category: { select: { title: true, slug: true } },
        modes: { select: { mode: true } },
        coverMedia: {
          select: {
            publicUrl: true,
            width: true,
            height: true,
            altText: true,
            isDecorative: true,
          },
        },
      },
    }),
    getPrisma().course.count({ where }),
    getPrisma().courseCategory.findMany({
      where: {
        status: "PUBLISHED",
        courses: { some: { ...scope, status: "PUBLISHED" } },
      },
      orderBy: { sortOrder: "asc" },
      select: { title: true, slug: true },
    }),
    getPrisma().course.findMany({
      where: {
        ...scope,
        status: "PUBLISHED",
        level: { not: null },
      },
      distinct: ["level"],
      select: { level: true },
      take: 50,
    }),
  ]);
  return {
    items: items.map(
      ({
        shortDescription,
        fullDescription,
        descriptionDocument,
        ...course
      }) => ({
        ...course,
        summary: courseCardSummary({
          shortDescription,
          descriptionDocument,
          fullDescription,
        }),
      }),
    ),
    total,
    categories,
    levels: levels.flatMap(({ level }) => (level ? [level] : [])),
    page: filters.page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export function getPublicCourses(filters: PublicCourseFilters) {
  return queryPublicCourses(filters);
}

export function listPublicCourseLanguages() {
  return getPrisma().courseLanguage.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    select: {
      id: true,
      title: true,
      slug: true,
      imagePath: true,
      _count: {
        select: { courses: { where: { status: "PUBLISHED" } } },
      },
    },
  });
}

export function getPublicCourseLanguage(slug: string) {
  return getPrisma().courseLanguage.findFirst({
    where: { slug, isActive: true },
    select: { id: true, title: true, slug: true, imagePath: true },
  });
}

export function listPublishedCoursesByLanguage(
  languageId: string,
  filters: PublicCourseFilters,
) {
  return queryPublicCourses(filters, { languageId });
}

export function getPublishedCourseCategories(limit = 6) {
  return getPrisma().courseCategory.findMany({
    where: {
      status: "PUBLISHED",
      courses: { some: { status: "PUBLISHED" } },
    },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    select: { title: true, slug: true },
    take: Math.min(Math.max(limit, 1), 12),
  });
}

export async function getPublishedCourse(slug: string) {
  return getPrisma().course.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: {
      category: { select: { title: true, slug: true } },
      courseLanguage: {
        select: { title: true, slug: true, isActive: true },
      },
      modes: true,
      coverMedia: true,
      galleryItems: { orderBy: { sortOrder: "asc" }, include: { media: true } },
      books: { orderBy: { sortOrder: "asc" } },
      prerequisites: { orderBy: { sortOrder: "asc" } },
      outcomes: { orderBy: { sortOrder: "asc" } },
      syllabusItems: { orderBy: { sortOrder: "asc" } },
      schedules: {
        where: { status: "PUBLISHED" },
        orderBy: { startDate: "asc" },
        include: {
          branch: { select: { title: true, slug: true, status: true } },
        },
      },
      instructors: {
        orderBy: { sortOrder: "asc" },
        where: { instructor: { status: "PUBLISHED" } },
        include: {
          instructor: {
            select: {
              displayName: true,
              slug: true,
              shortBio: true,
              profileMedia: true,
            },
          },
        },
      },
    },
  });
}

export async function getAdminInstructors(filters: {
  page: number;
  q: string;
  status: "ALL" | PublicationStatus;
}) {
  const where: Prisma.InstructorWhereInput = {
    ...(filters.q
      ? {
          OR: [
            { displayName: { contains: filters.q, mode: "insensitive" } },
            { slug: { contains: filters.q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(filters.status !== "ALL" ? { status: filters.status } : {}),
  };
  const [items, total] = await Promise.all([
    getPrisma().instructor.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (filters.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        displayName: true,
        slug: true,
        status: true,
        updatedAt: true,
        _count: { select: { courses: true, expertise: true } },
      },
    }),
    getPrisma().instructor.count({ where }),
  ]);
  return {
    items,
    total,
    page: filters.page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getPublishedInstructors(page: number, q = "") {
  const where: Prisma.InstructorWhereInput = {
    status: "PUBLISHED",
    ...(q ? { displayName: { contains: q, mode: "insensitive" } } : {}),
  };
  const [items, total] = await Promise.all([
    getPrisma().instructor.findMany({
      where,
      orderBy: { displayName: "asc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        displayName: true,
        slug: true,
        shortBio: true,
        profileMedia: true,
        expertise: { orderBy: { sortOrder: "asc" }, take: 4 },
      },
    }),
    getPrisma().instructor.count({ where }),
  ]);
  return {
    items,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getPublishedInstructor(slug: string) {
  return getPrisma().instructor.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: {
      profileMedia: true,
      expertise: { orderBy: { sortOrder: "asc" } },
      certificates: {
        where: { isPublic: true },
        orderBy: { sortOrder: "asc" },
      },
      courses: {
        where: { course: { status: "PUBLISHED" } },
        orderBy: { sortOrder: "asc" },
        include: {
          course: {
            select: { title: true, slug: true, shortDescription: true },
          },
        },
      },
    },
  });
}

export async function getPublishedBranches() {
  return getPrisma().branch.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { title: "asc" },
    include: { coverMedia: true },
  });
}
