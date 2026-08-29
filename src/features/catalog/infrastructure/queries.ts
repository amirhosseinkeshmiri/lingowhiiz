import "server-only";

import type { CourseMode, Prisma, PublicationStatus } from "@prisma/client";

import { getPrisma } from "@/server/database/prisma";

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
  const [categories, instructors, branches, media] = await Promise.all([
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
    getPrisma().instructor.findMany({
      where: courseId
        ? {
            OR: [
              { status: { not: "ARCHIVED" } },
              { courses: { some: { courseId } } },
            ],
          }
        : { status: { not: "ARCHIVED" } },
      orderBy: { displayName: "asc" },
      select: { id: true, displayName: true, status: true },
    }),
    getPrisma().branch.findMany({
      where: courseId
        ? {
            OR: [
              { status: { not: "ARCHIVED" } },
              { schedules: { some: { courseId } } },
            ],
          }
        : { status: { not: "ARCHIVED" } },
      orderBy: { title: "asc" },
      select: { id: true, title: true, status: true },
    }),
    getPrisma().mediaAsset.findMany({
      where: courseId
        ? {
            OR: [
              { status: "READY" },
              { courseCovers: { some: { id: courseId } } },
              { galleryItems: { some: { courseId } } },
            ],
          }
        : { status: "READY" },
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
  return { categories, instructors, branches, media };
}

export async function getCourseForEdit(id: string) {
  return getPrisma().course.findUnique({
    where: { id },
    include: {
      modes: { orderBy: { mode: "asc" } },
      books: { orderBy: { sortOrder: "asc" } },
      prerequisites: { orderBy: { sortOrder: "asc" } },
      outcomes: { orderBy: { sortOrder: "asc" } },
      syllabusItems: { orderBy: { sortOrder: "asc" } },
      instructors: { orderBy: { sortOrder: "asc" } },
      schedules: { orderBy: { startDate: "asc" } },
      galleryItems: { orderBy: { sortOrder: "asc" } },
    },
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
export async function getPublicCourses(filters: PublicCourseFilters) {
  const where: Prisma.CourseWhereInput = {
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
        level: true,
        pricingType: true,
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
        courses: { some: { status: "PUBLISHED" } },
      },
      orderBy: { sortOrder: "asc" },
      select: { title: true, slug: true },
    }),
    getPrisma().course.findMany({
      where: { status: "PUBLISHED", level: { not: null } },
      distinct: ["level"],
      select: { level: true },
      take: 50,
    }),
  ]);
  return {
    items,
    total,
    categories,
    levels: levels.flatMap(({ level }) => (level ? [level] : [])),
    page: filters.page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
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

export async function getPublishedCourseLanguages(limit = 12) {
  const languages = await getPrisma().course.groupBy({
    by: ["language"],
    where: { status: "PUBLISHED", language: { not: null } },
    orderBy: { language: "asc" },
    _count: { _all: true },
    take: Math.min(Math.max(limit, 1), 24),
  });

  return languages.flatMap((language) =>
    language.language
      ? [{ name: language.language, courseCount: language._count._all }]
      : [],
  );
}

export async function getPublishedCourse(slug: string) {
  return getPrisma().course.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: {
      category: { select: { title: true, slug: true } },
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
