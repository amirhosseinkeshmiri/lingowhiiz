"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";

import { getEnvironment } from "@/config/env";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { getPrisma } from "@/server/database/prisma";
import { resolveRequestId } from "@/server/security/request-id";
import {
  blogPostInputSchema,
  faqInputSchema,
  nextPublishedAt,
  testimonialInputSchema,
} from "../domain/validation";

export type ContentActionState = {
  ok: boolean;
  message: string;
  redirectTo?: string;
};

function assertSameOrigin(incoming: Headers) {
  const origin = incoming.get("origin");
  if (origin && new URL(origin).origin !== getEnvironment().appUrl.origin)
    throw new Error("مبدأ درخواست معتبر نیست.");
}

function eventName(
  domain: "blog" | "faq" | "testimonial",
  existing: { status: string } | null,
  status: string,
) {
  if (!existing) return `content.${domain}_created`;
  if (existing.status !== status) {
    if (status === "PUBLISHED") return `content.${domain}_published`;
    if (status === "ARCHIVED") return `content.${domain}_archived`;
    if (existing.status === "PUBLISHED") return `content.${domain}_unpublished`;
  }
  return `content.${domain}_updated`;
}

function failure(error: unknown, fallback: string): ContentActionState {
  if (error instanceof z.ZodError)
    return { ok: false, message: "مقادیر فرم کامل یا معتبر نیستند." };
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  )
    return { ok: false, message: "این نامک قبلاً استفاده شده است." };
  if (
    error instanceof Prisma.PrismaClientKnownRequestError ||
    error instanceof Prisma.PrismaClientUnknownRequestError ||
    error instanceof Prisma.PrismaClientInitializationError
  )
    return { ok: false, message: fallback };
  return {
    ok: false,
    message: error instanceof Error ? error.message : fallback,
  };
}

export async function saveBlogPostAction(
  _state: ContentActionState,
  form: FormData,
): Promise<ContentActionState> {
  try {
    const actor = await requireAdminRoutePermission("content.edit");
    const incoming = await headers();
    assertSameOrigin(incoming);
    const input = blogPostInputSchema.parse({
      id: String(form.get("id") ?? ""),
      title: form.get("title"),
      slug: form.get("slug"),
      excerpt: form.get("excerpt"),
      body: form.get("body"),
      category: form.get("category"),
      status: form.get("status"),
      seoTitle: form.get("seoTitle"),
      seoDescription: form.get("seoDescription"),
    });
    const requestId = resolveRequestId(incoming.get("x-request-id"));
    const saved = await getPrisma().$transaction(async (tx) => {
      const existing = input.id
        ? await tx.blogPost.findUnique({ where: { id: input.id } })
        : null;
      if (input.id && !existing) throw new Error("مقاله پیدا نشد.");
      const data = {
        title: input.title,
        slug: input.slug,
        excerpt: input.excerpt,
        body: input.body,
        category: input.category || null,
        status: input.status,
        publishedAt: nextPublishedAt(input.status, existing?.publishedAt),
        seoTitle: input.seoTitle,
        seoDescription: input.seoDescription,
      };
      const post = existing
        ? await tx.blogPost.update({ where: { id: existing.id }, data })
        : await tx.blogPost.create({ data });
      await tx.auditLog.create({
        data: {
          actorUserId: actor.userId,
          requestId,
          action: eventName("blog", existing, post.status),
          entityType: "BlogPost",
          entityId: post.id,
          metadata: {
            slug: post.slug,
            previousStatus: existing?.status ?? null,
            status: post.status,
            fields: ["title", "slug", "excerpt", "category", "seo", "status"],
          },
        },
      });
      return { post, oldSlug: existing?.slug };
    });
    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath(`/blog/${saved.post.slug}`);
    if (saved.oldSlug && saved.oldSlug !== saved.post.slug)
      revalidatePath(`/blog/${saved.oldSlug}`);
    revalidatePath("/sitemap.xml");
    revalidatePath("/admin/content/blog");
    return {
      ok: true,
      message: "مقاله ذخیره شد.",
      redirectTo: `/admin/content/blog/${saved.post.id}/edit`,
    };
  } catch (error) {
    return failure(error, "ذخیره مقاله انجام نشد.");
  }
}

export async function saveFaqItemAction(
  _state: ContentActionState,
  form: FormData,
): Promise<ContentActionState> {
  try {
    const actor = await requireAdminRoutePermission("content.edit");
    const incoming = await headers();
    assertSameOrigin(incoming);
    const input = faqInputSchema.parse({
      id: String(form.get("id") ?? ""),
      question: form.get("question"),
      answer: form.get("answer"),
      status: form.get("status"),
      sortOrder: form.get("sortOrder"),
    });
    const { id, ...data } = input;
    const saved = await getPrisma().$transaction(async (tx) => {
      const existing = id
        ? await tx.faqItem.findUnique({ where: { id } })
        : null;
      if (id && !existing) throw new Error("پرسش پیدا نشد.");
      const item = existing
        ? await tx.faqItem.update({ where: { id: existing.id }, data })
        : await tx.faqItem.create({ data });
      await tx.auditLog.create({
        data: {
          actorUserId: actor.userId,
          requestId: resolveRequestId(incoming.get("x-request-id")),
          action: eventName("faq", existing, item.status),
          entityType: "FaqItem",
          entityId: item.id,
          metadata: {
            previousStatus: existing?.status ?? null,
            status: item.status,
            sortOrder: item.sortOrder,
          },
        },
      });
      return item;
    });
    revalidatePath("/");
    revalidatePath("/faq");
    revalidatePath("/admin/content/faq");
    return {
      ok: true,
      message: "پرسش ذخیره شد.",
      redirectTo: `/admin/content/faq/${saved.id}/edit`,
    };
  } catch (error) {
    return failure(error, "ذخیره پرسش انجام نشد.");
  }
}

export async function saveTestimonialAction(
  _state: ContentActionState,
  form: FormData,
): Promise<ContentActionState> {
  try {
    const actor = await requireAdminRoutePermission("content.edit");
    const incoming = await headers();
    assertSameOrigin(incoming);
    const input = testimonialInputSchema.parse({
      id: String(form.get("id") ?? ""),
      quote: form.get("quote"),
      displayName: form.get("displayName"),
      context: form.get("context"),
      status: form.get("status"),
      sortOrder: form.get("sortOrder"),
      occurredAt: form.get("occurredAt"),
    });
    const { id, ...data } = input;
    const saved = await getPrisma().$transaction(async (tx) => {
      const existing = id
        ? await tx.testimonial.findUnique({ where: { id } })
        : null;
      if (id && !existing) throw new Error("نظر پیدا نشد.");
      const item = existing
        ? await tx.testimonial.update({ where: { id: existing.id }, data })
        : await tx.testimonial.create({ data });
      await tx.auditLog.create({
        data: {
          actorUserId: actor.userId,
          requestId: resolveRequestId(incoming.get("x-request-id")),
          action: eventName("testimonial", existing, item.status),
          entityType: "Testimonial",
          entityId: item.id,
          metadata: {
            previousStatus: existing?.status ?? null,
            status: item.status,
            sortOrder: item.sortOrder,
            hasAttribution: Boolean(item.displayName || item.context),
          },
        },
      });
      return item;
    });
    revalidatePath("/");
    revalidatePath("/admin/content/testimonials");
    return {
      ok: true,
      message: "نظر ذخیره شد.",
      redirectTo: `/admin/content/testimonials/${saved.id}/edit`,
    };
  } catch (error) {
    return failure(error, "ذخیره نظر انجام نشد.");
  }
}
