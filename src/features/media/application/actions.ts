"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";

import { getEnvironment } from "@/config/env";
import type { AdminAuthoringActionState } from "@/features/admin/presentation/admin-authoring";
import { requireAdminRoutePermission } from "@/features/authorization/application/guards";
import { getPrisma } from "@/server/database/prisma";
import { actionErrorMessage } from "@/server/errors/action-error";
import { ConflictError, ValidationError } from "@/server/errors/app-error";
import { createLogger } from "@/server/logging/logger";
import { resolveRequestId } from "@/server/security/request-id";
import { assertSameOriginHeaders } from "@/server/security/same-origin";

import {
  mediaEditMetadataSchema,
  mediaMetadataSchema,
  validateImageFile,
} from "../domain/media-policy";
import { getMediaStorage, MediaStorageError } from "../infrastructure/storage";
import { uploadMediaWithCompensation } from "./upload";

export type MediaActionState = AdminAuthoringActionState;
const logger = createLogger();
const MAX_FILES_PER_UPLOAD = 12;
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
} as const;

function uploadFailure(error: unknown, uploadedCount = 0): MediaActionState {
  if (error instanceof z.ZodError) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of error.issues) {
      const field = String(issue.path[0] ?? "");
      if (field && !fieldErrors[field]) fieldErrors[field] = issue.message;
    }
    return {
      ok: false,
      message: uploadedCount
        ? `${uploadedCount} تصویر بارگذاری شد؛ ادامهٔ بارگذاری متوقف شد.`
        : "بارگذاری انجام نشد. اطلاعات رسانه حفظ شده است.",
      fieldErrors,
    };
  }
  if (error instanceof ValidationError) {
    const fileError = /فایل|تصویر|حجم|نوع|ابعاد|محتوای واقعی|پسوند/.test(
      error.message,
    );
    return {
      ok: false,
      message: uploadedCount
        ? `${uploadedCount} تصویر بارگذاری شد؛ ${error.message}`
        : error.message,
      ...(fileError ? { fieldErrors: { files: error.message } } : {}),
    };
  }
  return {
    ok: false,
    message: uploadedCount
      ? `${uploadedCount} تصویر بارگذاری شد؛ ادامهٔ بارگذاری با خطا متوقف شد.`
      : actionErrorMessage(error, "بارگذاری انجام نشد."),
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

function uploadFiles(form: FormData) {
  const multiple = form
    .getAll("files")
    .filter((value): value is File => value instanceof File && value.size > 0);
  const legacy = form.get("file");
  return multiple.length
    ? { files: multiple, hasPerFileMetadata: true }
    : legacy instanceof File && legacy.size > 0
      ? { files: [legacy], hasPerFileMetadata: false }
      : { files: [], hasPerFileMetadata: false };
}

export async function uploadMediaAction(
  _state: MediaActionState,
  form: FormData,
): Promise<MediaActionState> {
  let uploadedCount = 0;
  try {
    const { actor, requestId } = await secureContext("media.upload");
    const storage = getMediaStorage();
    if (!(await storage.available()))
      throw new MediaStorageError("not_configured");
    const { files, hasPerFileMetadata } = uploadFiles(form);
    if (!files.length) throw new ValidationError("فایل تصویر لازم است.");
    if (files.length > MAX_FILES_PER_UPLOAD)
      throw new ValidationError(
        `در هر بار حداکثر ${MAX_FILES_PER_UPLOAD} تصویر قابل بارگذاری است.`,
      );
    const maximumBytes = getEnvironment().media.maxFileSizeBytes;
    if (files.reduce((sum, file) => sum + file.size, 0) > maximumBytes)
      throw new ValidationError(
        "مجموع حجم فایل‌های انتخاب‌شده از سقف مجاز بارگذاری بیشتر است.",
      );
    const entries = await Promise.all(
      files.map(async (file, index) => ({
        image: await validateImageFile(file, maximumBytes),
        metadata: mediaMetadataSchema.parse({
          altText: String(
            form.get(hasPerFileMetadata ? `altText:${index}` : "altText") ?? "",
          ),
          caption: String(
            form.get(hasPerFileMetadata ? `caption:${index}` : "caption") ?? "",
          ),
          isDecorative:
            form.get(
              hasPerFileMetadata ? `isDecorative:${index}` : "isDecorative",
            ) === "on",
        }),
      })),
    );

    for (const { image, metadata } of entries) {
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
                  storageKey: stored.storageKey,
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
      uploadedCount += 1;
    }
    revalidatePath("/admin/media");
    return {
      ok: true,
      message:
        uploadedCount === 1
          ? "تصویر با موفقیت بارگذاری شد."
          : `${uploadedCount} تصویر با موفقیت بارگذاری شد.`,
    };
  } catch (error) {
    if (error instanceof MediaStorageError)
      logger.warn("media_storage_operation_failed", { reason: error.reason });
    if (uploadedCount) revalidatePath("/admin/media");
    return uploadFailure(error, uploadedCount);
  }
}

export async function updateMediaAction(
  _state: MediaActionState,
  form: FormData,
): Promise<MediaActionState> {
  try {
    const { actor, requestId } = await secureContext("media.edit");
    const id = z
      .string()
      .uuid()
      .parse(String(form.get("id")));
    const metadata = mediaEditMetadataSchema.parse({
      fileName: String(form.get("fileName") ?? ""),
      altText: String(form.get("altText") ?? ""),
      caption: String(form.get("caption") ?? ""),
      isDecorative: form.get("isDecorative") === "on",
    });
    await getPrisma().$transaction(async (tx) => {
      const existing = await tx.mediaAsset.findUnique({
        where: { id },
        select: { status: true },
      });
      if (!existing) throw new ConflictError("رسانه پیدا نشد.");
      if (existing.status === "ARCHIVED")
        throw new ConflictError("رسانه در حال حذف است و قابل ویرایش نیست.");
      await tx.mediaAsset.update({
        where: { id },
        data: {
          fileName: metadata.fileName,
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
          metadata: {
            fields: ["fileName", "altText", "caption", "isDecorative"],
          },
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

type DeleteOutcome = "deleted" | "missing" | "referenced";

async function deleteOneMediaAsset(input: {
  id: string;
  actorUserId: string;
  requestId: string;
}): Promise<DeleteOutcome> {
  let deleted;
  try {
    deleted = await getPrisma().$transaction(async (tx) => {
      const asset = await tx.mediaAsset.findUnique({
        where: { id: input.id },
        select: {
          storageKey: true,
          mimeType: true,
          fileSize: true,
          _count: { select: referenceCountSelect },
        },
      });
      if (!asset) return null;
      if (Object.values(asset._count).some((count) => count > 0))
        return false as const;
      await tx.mediaAsset.delete({ where: { id: input.id } });
      await tx.auditLog.create({
        data: {
          actorUserId: input.actorUserId,
          requestId: input.requestId,
          action: "catalog.media_deleted",
          entityType: "MediaAsset",
          entityId: input.id,
          metadata: {
            storageKey: asset.storageKey,
            mimeType: asset.mimeType,
            fileSize: asset.fileSize,
          },
        },
      });
      return asset;
    });
  } catch (error) {
    const code =
      error && typeof error === "object" && "code" in error
        ? String(error.code)
        : "";
    if (code === "P2025") return "missing";
    if (code === "P2003") return "referenced";
    throw error;
  }
  if (deleted === null) return "missing";
  if (deleted === false) return "referenced";
  try {
    await getMediaStorage().delete(deleted.storageKey);
  } catch (error) {
    logger.warn("media_orphan_cleanup_required", {
      assetId: input.id,
      reason: error instanceof MediaStorageError ? error.reason : "unknown",
    });
  }
  return "deleted";
}

export async function deleteMediaAction(
  _state: MediaActionState,
  form: FormData,
): Promise<MediaActionState> {
  try {
    const { actor, requestId } = await secureContext("media.delete");
    const id = z
      .string()
      .uuid()
      .parse(String(form.get("id")));
    const outcome = await deleteOneMediaAsset({
      id,
      actorUserId: actor.userId,
      requestId,
    });
    if (outcome === "referenced")
      throw new ConflictError(
        "این فایل در بخش‌های دیگری از سایت استفاده شده و قابل حذف نیست.",
      );
    revalidatePath("/admin/media");
    return {
      ok: true,
      message:
        outcome === "missing"
          ? "این رسانه پیش‌تر حذف شده است."
          : "رسانه حذف شد.",
    };
  } catch (error) {
    return {
      ok: false,
      message: actionErrorMessage(error, "حذف انجام نشد."),
    };
  }
}

export async function bulkDeleteMediaAction(
  _state: MediaActionState,
  form: FormData,
): Promise<MediaActionState> {
  try {
    const { actor, requestId } = await secureContext("media.delete");
    const ids = [
      ...new Set(
        form
          .getAll("assetIds")
          .map(String)
          .filter((id) => z.string().uuid().safeParse(id).success),
      ),
    ].slice(0, 100);
    if (!ids.length)
      throw new ValidationError("حداقل یک رسانه را انتخاب کنید.");
    const totals = { deleted: 0, referenced: 0, missing: 0 };
    for (const id of ids) {
      const outcome = await deleteOneMediaAsset({
        id,
        actorUserId: actor.userId,
        requestId,
      });
      totals[outcome] += 1;
    }
    await getPrisma().auditLog.create({
      data: {
        actorUserId: actor.userId,
        requestId,
        action: "catalog.media_bulk_delete_completed",
        entityType: "MediaAsset",
        metadata: totals,
      },
    });
    revalidatePath("/admin/media");
    return {
      ok: true,
      message: `${totals.deleted} فایل حذف شد؛ ${totals.referenced} فایلِ در حال استفاده رد شد؛ ${totals.missing} فایل پیش‌تر حذف شده بود.`,
    };
  } catch (error) {
    return {
      ok: false,
      message: actionErrorMessage(error, "حذف گروهی انجام نشد."),
    };
  }
}
