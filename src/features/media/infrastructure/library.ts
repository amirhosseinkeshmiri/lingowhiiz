import "server-only";

import type { Prisma } from "@prisma/client";

import { getPrisma } from "@/server/database/prisma";

import type { MediaLibraryFilters, MediaUsageItem } from "../domain/library";
import { getMediaStorage } from "./storage";

export const MEDIA_LIBRARY_PAGE_SIZE = 24;

const referenceCountSelect = {
  courseCovers: true,
  instructorProfiles: true,
  branchCovers: true,
  galleryItems: true,
  placementQuestions: true,
  placementVersionQuestions: true,
  courseLanguageImages: true,
  campaignDesktopHeroes: true,
  campaignMobileHeroes: true,
} satisfies Prisma.MediaAssetCountOutputTypeSelect;

const usedWhere = {
  OR: [
    { courseCovers: { some: {} } },
    { instructorProfiles: { some: {} } },
    { branchCovers: { some: {} } },
    { galleryItems: { some: {} } },
    { placementQuestions: { some: {} } },
    { placementVersionQuestions: { some: {} } },
    { courseLanguageImages: { some: {} } },
    { campaignDesktopHeroes: { some: {} } },
    { campaignMobileHeroes: { some: {} } },
  ],
} satisfies Prisma.MediaAssetWhereInput;

const mimeTypes = {
  JPEG: "image/jpeg",
  PNG: "image/png",
  WEBP: "image/webp",
} as const;

function libraryWhere(filters: MediaLibraryFilters) {
  const clauses: Prisma.MediaAssetWhereInput[] = [];
  if (filters.q)
    clauses.push({
      OR: [
        { fileName: { contains: filters.q, mode: "insensitive" } },
        { altText: { contains: filters.q, mode: "insensitive" } },
        { caption: { contains: filters.q, mode: "insensitive" } },
        { mimeType: { contains: filters.q, mode: "insensitive" } },
      ],
    });
  if (filters.status !== "ALL") clauses.push({ status: filters.status });
  if (filters.type !== "ALL")
    clauses.push({ mimeType: mimeTypes[filters.type] });
  if (filters.usage === "USED") clauses.push(usedWhere);
  if (filters.usage === "UNUSED") clauses.push({ NOT: usedWhere });
  return clauses.length ? { AND: clauses } : {};
}

function libraryOrderBy(filters: MediaLibraryFilters) {
  const orderBy =
    filters.sort === "oldest"
      ? [{ createdAt: "asc" as const }, { id: "asc" as const }]
      : filters.sort === "name"
        ? [{ fileName: "asc" as const }, { id: "asc" as const }]
        : filters.sort === "size"
          ? [{ fileSize: "desc" as const }, { id: "asc" as const }]
          : [{ createdAt: "desc" as const }, { id: "desc" as const }];
  return orderBy satisfies Prisma.MediaAssetOrderByWithRelationInput[];
}

export async function getMediaLibraryPage(filters: MediaLibraryFilters) {
  const where = libraryWhere(filters);
  const page = filters.page;
  const [total, items, totals] = await Promise.all([
    getPrisma().mediaAsset.count({ where }),
    getPrisma().mediaAsset.findMany({
      where,
      orderBy: libraryOrderBy(filters),
      skip: (page - 1) * MEDIA_LIBRARY_PAGE_SIZE,
      take: MEDIA_LIBRARY_PAGE_SIZE,
      select: {
        id: true,
        publicUrl: true,
        fileName: true,
        mimeType: true,
        fileSize: true,
        width: true,
        height: true,
        altText: true,
        caption: true,
        isDecorative: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        _count: { select: referenceCountSelect },
      },
    }),
    getPrisma().mediaAsset.aggregate({
      _count: { _all: true },
      _sum: { fileSize: true },
    }),
  ]);
  return {
    items,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / MEDIA_LIBRARY_PAGE_SIZE)),
    storedCount: totals._count._all,
    storedBytes: totals._sum.fileSize ?? 0,
  };
}

export async function getMediaAssetDetail(id: string) {
  const asset = await getPrisma().mediaAsset.findUnique({
    where: { id },
    select: {
      id: true,
      storageKey: true,
      publicUrl: true,
      fileName: true,
      mimeType: true,
      fileSize: true,
      width: true,
      height: true,
      altText: true,
      caption: true,
      isDecorative: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      _count: { select: referenceCountSelect },
      courseCovers: { select: { id: true, title: true }, take: 50 },
      instructorProfiles: {
        select: { id: true, displayName: true },
        take: 50,
      },
      branchCovers: { select: { id: true, title: true }, take: 50 },
      galleryItems: {
        select: { course: { select: { id: true, title: true } } },
        take: 50,
      },
      placementQuestions: {
        select: { test: { select: { id: true, title: true } } },
        take: 50,
      },
      placementVersionQuestions: {
        select: {
          version: { select: { test: { select: { id: true, title: true } } } },
        },
        take: 50,
      },
      courseLanguageImages: { select: { id: true, title: true }, take: 50 },
    },
  });
  if (!asset) return null;

  const usage: MediaUsageItem[] = [
    ...asset.courseCovers.map((course) => ({
      key: `course-cover-${course.id}`,
      type: "تصویر دوره",
      title: course.title,
      href: `/admin/courses/${course.id}/edit`,
    })),
    ...asset.instructorProfiles.map((instructor) => ({
      key: `instructor-${instructor.id}`,
      type: "تصویر مدرس",
      title: instructor.displayName,
      href: `/admin/instructors/${instructor.id}/edit`,
    })),
    ...asset.branchCovers.map((branch) => ({
      key: `branch-${branch.id}`,
      type: "تصویر شعبه",
      title: branch.title,
      href: `/admin/branches/${branch.id}/edit`,
    })),
    ...asset.galleryItems.map(({ course }, index) => ({
      key: `gallery-${course.id}-${index}`,
      type: "گالری دوره",
      title: course.title,
      href: `/admin/courses/${course.id}/edit`,
    })),
    ...asset.placementQuestions.map(({ test }, index) => ({
      key: `placement-question-${test.id}-${index}`,
      type: "پرسش آزمون",
      title: test.title,
      href: `/admin/placement-tests/${test.id}/questions`,
    })),
    ...asset.placementVersionQuestions.map(({ version }, index) => ({
      key: `placement-version-${version.test.id}-${index}`,
      type: "نسخه منتشرشده آزمون",
      title: version.test.title,
      href: `/admin/placement-tests/${version.test.id}/questions`,
    })),
    ...asset.courseLanguageImages.map((language) => ({
      key: `course-language-${language.id}`,
      type: "زبان‌های دوره",
      title: language.title,
      href: "/admin/course-languages",
    })),
    ...(
      [
        ["desktop", asset._count.campaignDesktopHeroes, "تصویر دسکتاپ کمپین"],
        ["mobile", asset._count.campaignMobileHeroes, "تصویر موبایل کمپین"],
      ] as const
    ).flatMap(([key, count, label]) =>
      count > 0
        ? [
            {
              key: `campaign-${key}`,
              type: label,
              title: `${count.toLocaleString("fa-IR")} ارجاع`,
              href: "/admin/campaigns",
            },
          ]
        : [],
    ),
  ];
  const storage = getMediaStorage();
  const fileExists = storage.exists
    ? await storage.exists(asset.storageKey).catch(() => false)
    : null;
  return {
    id: asset.id,
    storageKey: asset.storageKey,
    publicUrl: asset.publicUrl,
    fileName: asset.fileName,
    mimeType: asset.mimeType,
    fileSize: asset.fileSize,
    width: asset.width,
    height: asset.height,
    altText: asset.altText,
    caption: asset.caption,
    isDecorative: asset.isDecorative,
    status: asset.status,
    createdAt: asset.createdAt,
    updatedAt: asset.updatedAt,
    _count: asset._count,
    usage,
    fileExists,
  };
}

export async function scanMediaStorageOrphans() {
  const storage = getMediaStorage();
  if (!storage.listKeys) return null;
  const storageKeys = await storage.listKeys();
  const known = new Set<string>();
  for (let offset = 0; offset < storageKeys.length; offset += 500) {
    const rows = await getPrisma().mediaAsset.findMany({
      where: { storageKey: { in: storageKeys.slice(offset, offset + 500) } },
      select: { storageKey: true },
    });
    for (const row of rows) known.add(row.storageKey);
  }
  return storageKeys.filter((key) => !known.has(key));
}
