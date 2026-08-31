"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getEnvironment } from "@/config/env";
import type { AdminAuthoringActionState } from "@/features/admin/presentation/admin-authoring";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { getPrisma } from "@/server/database/prisma";
import { actionErrorMessage } from "@/server/errors/action-error";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/server/errors/app-error";
import { resolveRequestId } from "@/server/security/request-id";
import { assertSameOriginHeaders } from "@/server/security/same-origin";
import { createLogger } from "@/server/logging/logger";

import { mediaMetadataSchema, validateImageFile } from "../domain/media-policy";
import { getMediaStorage, MediaStorageError } from "../infrastructure/storage";
import { uploadMediaWithCompensation } from "./upload";

export type MediaActionState = AdminAuthoringActionState;
const logger = createLogger();

function uploadFailure(error: unknown): MediaActionState {
  if (error instanceof z.ZodError) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of error.issues) {
      const field = String(issue.path[0] ?? "");
      if (field && !fieldErrors[field]) fieldErrors[field] = issue.message;
    }
    return {
      ok: false,
      message: "بارگذاری انجام نشد. اطلاعات رسانه حفظ شده است.",
      fieldErrors,
    };
  }
  if (error instanceof ValidationError) {
    const fileError = /فایل|تصویر|حجم|نوع|ابعاد|محتوای واقعی/.test(
      error.message,
    );
    return {
      ok: false,
      message: error.message,
      ...(fileError ? { fieldErrors: { file: error.message } } : {}),
    };
  }
  return {
    ok: false,
    message: actionErrorMessage(error, "بارگذاری انجام نشد."),
  };
}

async function secureContext(
  permission: "media.upload" | "media.edit" | "media.delete",
) {
  const actor = await requireAdminRoutePermission(
    permission === "media.edit" ? "media.upload" : permission,
  );
  const incoming = await headers();
  assertSameOriginHeaders(incoming);
  return { actor, requestId: resolveRequestId(incoming.get("x-request-id")) };
}

export async function uploadMediaAction(
  _state: MediaActionState,
  form: FormData,
): Promise<MediaActionState> {
  try {
    const { actor, requestId } = await secureContext("media.upload");
    const storage = getMediaStorage();
    if (!(await storage.available()))
      throw new MediaStorageError("not_configured");
    const file = form.get("file");
    if (!(file instanceof File))
      throw new ValidationError("فایل تصویر لازم است.");
    const metadata = mediaMetadataSchema.parse({
      altText: String(form.get("altText") ?? ""),
      caption: String(form.get("caption") ?? ""),
      isDecorative: form.get("isDecorative") === "on",
    });
    const image = await validateImageFile(
      file,
      getEnvironment().media.maxFileSizeBytes,
    );
    await uploadMediaWithCompensation({
      storage,
      image,
      persist: (stored) =>
        getPrisma().$transaction(async (tx) => {
          const asset = await tx.mediaAsset.create({
            data: {
              storageProvider: getEnvironment().media.provider,
              storageKey: stored.storageKey,
              publicUrl: stored.publicUrl,
              fileName: image.fileName,
              mimeType: image.mimeType,
              fileSize: image.bytes.byteLength,
              width: image.width,
              height: image.height,
              altText: metadata.altText || null,
              caption: metadata.caption || null,
              isDecorative: metadata.isDecorative,
              status: "READY",
              createdByUserId: actor.userId,
            },
          });
          await tx.auditLog.create({
            data: {
              actorUserId: actor.userId,
              requestId,
              action: "catalog.media_uploaded",
              entityType: "MediaAsset",
              entityId: asset.id,
              metadata: {
                mimeType: image.mimeType,
                fileSize: image.bytes.byteLength,
                width: image.width,
                height: image.height,
              },
            },
          });
          return asset;
        }),
    });
    revalidatePath("/admin/media");
    return { ok: true, message: "تصویر با موفقیت بارگذاری شد." };
  } catch (error) {
    if (error instanceof MediaStorageError)
      logger.warn("media_storage_operation_failed", { reason: error.reason });
    return uploadFailure(error);
  }
}

export async function updateMediaAction(
  _state: MediaActionState,
  form: FormData,
): Promise<MediaActionState> {
  try {
    const { actor, requestId } = await secureContext("media.edit");
    const id = String(form.get("id"));
    const metadata = mediaMetadataSchema.parse({
      altText: String(form.get("altText") ?? ""),
      caption: String(form.get("caption") ?? ""),
      isDecorative: form.get("isDecorative") === "on",
    });
    const existing = await getPrisma().mediaAsset.findUnique({
      where: { id },
      select: { status: true },
    });
    if (!existing) throw new NotFoundError("رسانه پیدا نشد.");
    if (existing.status === "ARCHIVED")
      throw new ConflictError("رسانه در حال حذف است و قابل ویرایش نیست.");
    await getPrisma().$transaction(async (tx) => {
      await tx.mediaAsset.update({
        where: { id },
        data: {
          altText: metadata.altText || null,
          caption: metadata.caption || null,
          isDecorative: metadata.isDecorative,
          status: "READY",
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: actor.userId,
          requestId,
          action: "catalog.media_metadata_changed",
          entityType: "MediaAsset",
          entityId: id,
          metadata: { fields: ["altText", "caption", "isDecorative"] },
        },
      });
    });
    revalidatePath("/admin/media");
    revalidatePath("/courses");
    revalidatePath("/instructors");
    revalidatePath("/branches");
    return { ok: true, message: "اطلاعات رسانه ذخیره شد." };
  } catch (error) {
    return {
      ok: false,
      message: actionErrorMessage(error, "ویرایش انجام نشد."),
    };
  }
}

export async function deleteMediaAction(
  _state: MediaActionState,
  form: FormData,
): Promise<MediaActionState> {
  try {
    const { actor, requestId } = await secureContext("media.delete");
    const id = String(form.get("id"));
    const asset = await getPrisma().mediaAsset.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            courseCovers: true,
            instructorProfiles: true,
            branchCovers: true,
            galleryItems: true,
            placementQuestions: true,
            placementVersionQuestions: true,
          },
        },
      },
    });
    if (!asset) throw new NotFoundError("رسانه پیدا نشد.");
    if (Object.values(asset._count).some((count) => count > 0))
      throw new ConflictError("رسانه در حال استفاده است و قابل حذف نیست.");
    await getPrisma().mediaAsset.update({
      where: { id },
      data: { status: "ARCHIVED" },
    });
    await getMediaStorage().delete(asset.storageKey);
    await getPrisma().$transaction([
      getPrisma().mediaAsset.delete({ where: { id } }),
      getPrisma().auditLog.create({
        data: {
          actorUserId: actor.userId,
          requestId,
          action: "catalog.media_deleted",
          entityType: "MediaAsset",
          entityId: id,
          metadata: { mimeType: asset.mimeType, fileSize: asset.fileSize },
        },
      }),
    ]);
    revalidatePath("/admin/media");
    return { ok: true, message: "رسانه حذف شد." };
  } catch (error) {
    return {
      ok: false,
      message: actionErrorMessage(error, "حذف انجام نشد."),
    };
  }
}
