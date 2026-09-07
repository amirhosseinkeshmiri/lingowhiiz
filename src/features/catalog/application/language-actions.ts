"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { getPrisma } from "@/server/database/prisma";
import { actionErrorMessage } from "@/server/errors/action-error";
import { resolveRequestId } from "@/server/security/request-id";
import { assertSameOriginHeaders } from "@/server/security/same-origin";

import { courseLanguageInputSchema } from "../domain/course-language";
import type { CatalogActionState } from "./actions";

export async function saveCourseLanguageAction(
  _state: CatalogActionState,
  form: FormData,
): Promise<CatalogActionState> {
  try {
    const actor = await requireAdminRoutePermission("courses.edit");
    const incoming = await headers();
    assertSameOriginHeaders(incoming);
    const input = courseLanguageInputSchema.parse({
      id: String(form.get("id") ?? ""),
      title: form.get("title"),
      slug: form.get("slug"),
      imagePath: form.get("imagePath"),
      status: form.get("status"),
      sortOrder: form.get("sortOrder"),
    });
    const prisma = getPrisma();
    const current = input.id
      ? await prisma.courseLanguage.findUnique({
          where: { id: input.id },
          select: { isActive: true, slug: true },
        })
      : null;
    if (input.id && !current)
      return { ok: false, message: "زبان دوره پیدا نشد." };
    if (input.status === "ACTIVE" || current?.isActive)
      await requireAdminRoutePermission("courses.publish");

    const language = await prisma.$transaction(async (transaction) => {
      const data = {
        title: input.title,
        slug: input.slug,
        imagePath: input.imagePath,
        isActive: input.status === "ACTIVE",
        sortOrder: input.sortOrder,
      };
      const saved = input.id
        ? await transaction.courseLanguage.update({
            where: { id: input.id },
            data,
          })
        : await transaction.courseLanguage.create({ data });
      await transaction.auditLog.create({
        data: {
          actorUserId: actor.userId,
          requestId: resolveRequestId(incoming.get("x-request-id")),
          action: input.id
            ? "catalog.course_language_edited"
            : "catalog.course_language_created",
          entityType: "CourseLanguage",
          entityId: saved.id,
          metadata: {
            fields: ["title", "slug", "imagePath", "isActive", "sortOrder"],
          },
        },
      });
      return saved;
    });

    revalidatePath("/courses");
    revalidatePath(`/courses/language/${language.slug}`);
    if (current?.slug && current.slug !== language.slug)
      revalidatePath(`/courses/language/${current.slug}`);
    revalidatePath("/admin/course-languages");
    return { ok: true, message: "زبان دوره ذخیره شد." };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    )
      return {
        ok: false,
        message: "این اسلاگ قبلاً برای زبان دیگری استفاده شده است.",
        fieldErrors: { slug: "اسلاگ زبان باید یکتا باشد." },
      };
    return {
      ok: false,
      message: actionErrorMessage(error, "ذخیره زبان دوره انجام نشد."),
    };
  }
}
