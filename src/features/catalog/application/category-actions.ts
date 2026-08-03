"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { getEnvironment } from "@/config/env";
import { getPrisma } from "@/server/database/prisma";
import { resolveRequestId } from "@/server/security/request-id";
import { slugSchema } from "../domain/validation";
import type { CatalogActionState } from "./actions";

const categorySchema = z.object({
  id: z.union([z.literal(""), z.string().uuid()]),
  key: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(2).max(160),
  slug: slugSchema,
  shortDescription: z.string().trim().max(320),
  description: z.string().trim().max(10_000),
  sortOrder: z.coerce.number().int().min(0).max(10_000),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
});

export async function saveCategoryAction(
  _state: CatalogActionState,
  form: FormData,
): Promise<CatalogActionState> {
  try {
    const actor = await requireAdminRoutePermission("courses.edit");
    const incoming = await headers();
    const origin = incoming.get("origin");
    if (origin && new URL(origin).origin !== getEnvironment().appUrl.origin)
      throw new Error("مبدأ درخواست معتبر نیست.");
    const input = categorySchema.parse({
      id: String(form.get("id") ?? ""),
      key: form.get("key"),
      title: form.get("title"),
      slug: form.get("slug"),
      shortDescription: form.get("shortDescription"),
      description: form.get("description"),
      sortOrder: form.get("sortOrder"),
      status: form.get("status"),
    });
    if (input.status !== "DRAFT")
      await requireAdminRoutePermission("courses.publish");
    const data = {
      key: input.key,
      title: input.title,
      slug: input.slug,
      shortDescription: input.shortDescription || null,
      description: input.description || null,
      sortOrder: input.sortOrder,
      status: input.status,
      publishedAt: input.status === "PUBLISHED" ? new Date() : null,
      archivedAt: input.status === "ARCHIVED" ? new Date() : null,
    };
    const category = input.id
      ? await getPrisma().courseCategory.update({
          where: { id: input.id },
          data,
        })
      : await getPrisma().courseCategory.create({ data });
    await getPrisma().auditLog.create({
      data: {
        actorUserId: actor.userId,
        requestId: resolveRequestId(incoming.get("x-request-id")),
        action: input.id
          ? "catalog.category_edited"
          : "catalog.category_created",
        entityType: "CourseCategory",
        entityId: category.id,
        metadata: { fields: ["title", "slug", "sortOrder", "status"] },
      },
    });
    revalidatePath("/courses");
    revalidatePath("/admin/course-categories");
    return { ok: true, message: "دسته‌بندی ذخیره شد." };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error ? error.message : "ذخیره دسته‌بندی انجام نشد.",
    };
  }
}
