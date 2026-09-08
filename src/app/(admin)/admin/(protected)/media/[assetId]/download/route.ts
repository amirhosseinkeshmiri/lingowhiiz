import type { NextRequest } from "next/server";

import { requirePermission } from "@/features/authorization/application/guards";
import {
  authErrorResponse,
  privateHeaders,
  requestIdFor,
} from "@/features/auth/infrastructure/http";
import { createMediaFileResponse } from "@/features/media/infrastructure/delivery";
import { getMediaStorage } from "@/features/media/infrastructure/storage";
import { getPrisma } from "@/server/database/prisma";
import { NotFoundError } from "@/server/errors/app-error";

export const runtime = "nodejs";

function contentDisposition(fileName: string, mimeType: string) {
  const extension =
    mimeType === "image/png"
      ? "png"
      : mimeType === "image/webp"
        ? "webp"
        : "jpg";
  const safeName = fileName.replace(/[\r\n]/g, " ").slice(0, 240);
  const encoded = encodeURIComponent(safeName).replace(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename="lingowhiiz-media.${extension}"; filename*=UTF-8''${encoded}`;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ assetId: string }> },
) {
  const requestId = requestIdFor(request);
  try {
    await requirePermission("media.view");
    const { assetId } = await context.params;
    const asset = await getPrisma().mediaAsset.findUnique({
      where: { id: assetId },
      select: { storageKey: true, fileName: true, mimeType: true },
    });
    if (!asset) throw new NotFoundError("رسانه پیدا نشد.");
    const file = await createMediaFileResponse({
      storage: getMediaStorage(),
      storageKey: asset.storageKey,
      mimeType: asset.mimeType,
      isPublic: false,
    });
    if (!file) throw new NotFoundError("فایل رسانه پیدا نشد.");
    const headers = new Headers(file.headers);
    for (const [key, value] of Object.entries(privateHeaders))
      headers.set(key, value);
    headers.set("x-request-id", requestId);
    headers.set(
      "content-disposition",
      contentDisposition(asset.fileName, asset.mimeType),
    );
    return new Response(file.body, { headers });
  } catch (error) {
    return authErrorResponse(error, requestId);
  }
}
