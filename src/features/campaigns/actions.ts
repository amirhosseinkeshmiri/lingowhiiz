"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { requireAllPermissions } from "@/features/authorization/application/guards";
import type { CatalogActionState } from "@/features/catalog/application/actions";
import { getCourseLanguageMediaChoices } from "@/features/catalog/infrastructure/course-language-media";
import { getPrisma } from "@/server/database/prisma";
import { actionErrorMessage } from "@/server/errors/action-error";
import {
  ConflictError,
  NotFoundError,
  PermissionDeniedError,
  ValidationError,
} from "@/server/errors/app-error";
import { resolveRequestId } from "@/server/security/request-id";
import { assertSameOriginHeaders } from "@/server/security/same-origin";
import {
  heroMimeTypes,
  heroPreviewPath,
  readCampaignForm,
  validatePublication,
} from "./domain";

async function campaignActor() {
  const actor = await requireAllPermissions([
    "campaigns.view",
    "campaigns.manage",
  ]);
  const incoming = await headers();
  assertSameOriginHeaders(incoming);
  return { actor, requestId: resolveRequestId(incoming.get("x-request-id")) };
}

function failure(error: unknown): CatalogActionState {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002")
      return { ok: false, message: "این اسلاگ قبلاً استفاده شده است." };
    if (error.code === "P2003")
      return { ok: false, message: "رسانه انتخاب‌شده دیگر در دسترس نیست." };
  }
  return {
    ok: false,
    message: actionErrorMessage(error, "ذخیره کمپین انجام نشد."),
  };
}

export async function saveCampaign(
  id: string | null,
  _state: CatalogActionState,
  form: FormData,
): Promise<CatalogActionState> {
  try {
    const { actor, requestId } = await campaignActor();
    if (id !== null && !z.uuid().safeParse(id).success)
      throw new NotFoundError();
    const data = readCampaignForm(form);
    const publish = form.get("intent") === "publish";
    const saved = await getPrisma().$transaction(async (tx) => {
      const current = id
        ? await tx.campaign.findUnique({ where: { id } })
        : null;
      if (id && !current) throw new NotFoundError("کمپین یافت نشد.");
      if (current?.publicationStatus === "ARCHIVED")
        throw new ConflictError("کمپین آرشیوشده قابل ویرایش یا انتشار نیست.");
      if (current && form.get("version") !== current.updatedAt.toISOString())
        throw new ConflictError(
          "کمپین تغییر کرده است. صفحه را تازه‌سازی کنید.",
        );
      if (
        current &&
        (current.publishedAt || current.publicationStatus === "PUBLISHED") &&
        data.slug !== current.slug
      )
        throw new ValidationError("اسلاگ پس از انتشار قابل تغییر نیست.");
      const now = new Date();
      const firstPublication =
        publish && current?.publicationStatus !== "PUBLISHED";
      if (publish || current?.publicationStatus === "PUBLISHED")
        validatePublication(data, now, firstPublication);
      if (
        (data.desktopHeroMediaId !== (current?.desktopHeroMediaId ?? null) ||
          data.mobileHeroMediaId !== (current?.mobileHeroMediaId ?? null)) &&
        !actor.permissions.has("media.view")
      )
        throw new PermissionDeniedError();
      const mediaIds = [
        ...new Set(
          [data.desktopHeroMediaId, data.mobileHeroMediaId].filter(
            (value) => value !== null,
          ),
        ),
      ];
      if (
        mediaIds.length &&
        (await tx.mediaAsset.count({
          where: {
            id: { in: mediaIds },
            status: "READY",
            mimeType: { in: heroMimeTypes },
          },
        })) !== mediaIds.length
      )
        throw new ValidationError(
          "هر تصویر انتخاب‌شده باید یک رسانه آماده و معتبر باشد.",
        );
      const values = {
        ...data,
        ...(firstPublication
          ? {
              publicationStatus: "PUBLISHED" as const,
              publishedAt: current?.publishedAt ?? now,
            }
          : {}),
      };
      const campaign = current
        ? await tx.campaign
            .updateMany({
              where: {
                id: current.id,
                publicationStatus: current.publicationStatus,
                updatedAt: current.updatedAt,
              },
              data: {
                ...values,
                updatedAt: new Date(
                  Math.max(now.getTime(), current.updatedAt.getTime() + 1),
                ),
              },
            })
            .then(({ count }) => {
              if (!count)
                throw new ConflictError(
                  "کمپین تغییر کرده است. صفحه را تازه‌سازی کنید.",
                );
              return { id: current.id };
            })
        : await tx.campaign.create({ data: values, select: { id: true } });
      await tx.auditLog.createMany({
        data: [
          {
            actorUserId: actor.userId,
            requestId,
            action: current ? "campaign.updated" : "campaign.created",
            entityType: "Campaign",
            entityId: campaign.id,
          },
          ...(firstPublication
            ? [
                {
                  actorUserId: actor.userId,
                  requestId,
                  action: "campaign.published",
                  entityType: "Campaign",
                  entityId: campaign.id,
                },
              ]
            : []),
        ],
      });
      return campaign;
    });
    revalidatePath("/admin/campaigns");
    revalidatePath(`/admin/campaigns/${saved.id}`);
    return {
      ok: true,
      message: publish ? "کمپین منتشر شد." : "کمپین ذخیره شد.",
      ...(!id ? { redirectTo: `/admin/campaigns/${saved.id}` } : {}),
    };
  } catch (error) {
    return failure(error);
  }
}

export async function archiveCampaign(id: string): Promise<CatalogActionState> {
  try {
    const { actor, requestId } = await campaignActor();
    if (!z.uuid().safeParse(id).success) throw new NotFoundError();
    await getPrisma().$transaction(async (tx) => {
      const result = await tx.campaign.updateMany({
        where: { id, publicationStatus: { not: "ARCHIVED" } },
        data: { publicationStatus: "ARCHIVED", archivedAt: new Date() },
      });
      if (!result.count)
        throw new ConflictError("کمپین یافت نشد یا قبلاً آرشیو شده است.");
      await tx.auditLog.create({
        data: {
          actorUserId: actor.userId,
          requestId,
          action: "campaign.archived",
          entityType: "Campaign",
          entityId: id,
        },
      });
    });
    revalidatePath("/admin/campaigns");
    revalidatePath(`/admin/campaigns/${id}`);
    return { ok: true, message: "کمپین آرشیو شد." };
  } catch (error) {
    return failure(error);
  }
}

export async function browseCampaignMedia(query: string, page: number) {
  try {
    const { actor } = await campaignActor();
    if (!actor.permissions.has("media.view")) throw new PermissionDeniedError();
    const filters = z
      .object({
        query: z.string().trim().max(120),
        page: z.number().int().min(1).max(10_000),
      })
      .parse({ query, page });
    const result = await getCourseLanguageMediaChoices(
      filters.query,
      filters.page,
    );
    return {
      ...result,
      items: result.items.map(({ id, fileName, storageKey }) => ({
        id,
        fileName,
        preview: heroPreviewPath(storageKey),
      })),
    };
  } catch {
    return null;
  }
}
