import "server-only";

import type { Prisma } from "@prisma/client";

import { getPrisma } from "@/server/database/prisma";
import type { z } from "zod";
import type {
  adminContentFilterSchema,
  publicBlogFilterSchema,
} from "../domain/filters";

const ADMIN_PAGE_SIZE = 20;
const PUBLIC_PAGE_SIZE = 9;

type AdminFilters = z.infer<typeof adminContentFilterSchema>;
type PublicFilters = z.infer<typeof publicBlogFilterSchema>;

function pageResult<T>(items: T[], total: number, page: number, size: number) {
  return {
    items,
    page,
    pageCount: Math.max(1, Math.ceil(total / size)),
    total,
  };
}

export async function getAdminBlogPosts(filters: AdminFilters) {
  const where: Prisma.BlogPostWhereInput = {
    ...(filters.status === "ALL" ? {} : { status: filters.status }),
    ...(filters.q
      ? {
          OR: [
            { title: { contains: filters.q, mode: "insensitive" } },
            { slug: { contains: filters.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const [items, total] = await Promise.all([
    getPrisma().blogPost.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      skip: (filters.page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
    }),
    getPrisma().blogPost.count({ where }),
  ]);
  return pageResult(items, total, filters.page, ADMIN_PAGE_SIZE);
}

export async function getAdminFaqItems(filters: AdminFilters) {
  const where: Prisma.FaqItemWhereInput = {
    ...(filters.status === "ALL" ? {} : { status: filters.status }),
    ...(filters.q
      ? { question: { contains: filters.q, mode: "insensitive" } }
      : {}),
  };
  const [items, total] = await Promise.all([
    getPrisma().faqItem.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      skip: (filters.page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
    }),
    getPrisma().faqItem.count({ where }),
  ]);
  return pageResult(items, total, filters.page, ADMIN_PAGE_SIZE);
}

export async function getAdminTestimonials(filters: AdminFilters) {
  const where: Prisma.TestimonialWhereInput = {
    ...(filters.status === "ALL" ? {} : { status: filters.status }),
    ...(filters.q
      ? {
          OR: [
            { quote: { contains: filters.q, mode: "insensitive" } },
            { displayName: { contains: filters.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const [items, total] = await Promise.all([
    getPrisma().testimonial.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      skip: (filters.page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
    }),
    getPrisma().testimonial.count({ where }),
  ]);
  return pageResult(items, total, filters.page, ADMIN_PAGE_SIZE);
}

export function getBlogPostForEdit(id: string) {
  return getPrisma().blogPost.findUnique({ where: { id } });
}

export function getFaqItemForEdit(id: string) {
  return getPrisma().faqItem.findUnique({ where: { id } });
}

export function getTestimonialForEdit(id: string) {
  return getPrisma().testimonial.findUnique({ where: { id } });
}

export async function getPublishedBlogPosts(filters: PublicFilters) {
  const where: Prisma.BlogPostWhereInput = {
    status: "PUBLISHED",
    publishedAt: { not: null, lte: new Date() },
    ...(filters.category ? { category: filters.category } : {}),
  };
  const [items, total] = await Promise.all([
    getPrisma().blogPost.findMany({
      where,
      select: {
        slug: true,
        title: true,
        excerpt: true,
        category: true,
        publishedAt: true,
      },
      orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
      skip: (filters.page - 1) * PUBLIC_PAGE_SIZE,
      take: PUBLIC_PAGE_SIZE,
    }),
    getPrisma().blogPost.count({ where }),
  ]);
  return pageResult(items, total, filters.page, PUBLIC_PAGE_SIZE);
}

export function getPublishedBlogPost(slug: string) {
  return getPrisma().blogPost.findFirst({
    where: {
      slug,
      status: "PUBLISHED",
      publishedAt: { not: null, lte: new Date() },
    },
    select: {
      slug: true,
      title: true,
      excerpt: true,
      body: true,
      category: true,
      publishedAt: true,
      updatedAt: true,
      seoTitle: true,
      seoDescription: true,
    },
  });
}

export function getPublishedFaqItems() {
  return getPrisma().faqItem.findMany({
    where: { status: "PUBLISHED" },
    select: { id: true, question: true, answer: true },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });
}

export function getPublishedTestimonials(limit = 6) {
  return getPrisma().testimonial.findMany({
    where: { status: "PUBLISHED" },
    select: {
      id: true,
      quote: true,
      displayName: true,
      context: true,
      occurredAt: true,
    },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    take: Math.min(Math.max(limit, 1), 12),
  });
}

export function getLatestPublishedBlogPosts(limit = 3) {
  return getPrisma().blogPost.findMany({
    where: {
      status: "PUBLISHED",
      publishedAt: { not: null, lte: new Date() },
    },
    select: { slug: true, title: true, excerpt: true, publishedAt: true },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: Math.min(Math.max(limit, 1), 6),
  });
}

export function getPublishedBlogSitemapRecords() {
  return getPrisma().blogPost.findMany({
    where: {
      status: "PUBLISHED",
      publishedAt: { not: null, lte: new Date() },
    },
    select: { slug: true, updatedAt: true },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
  });
}
