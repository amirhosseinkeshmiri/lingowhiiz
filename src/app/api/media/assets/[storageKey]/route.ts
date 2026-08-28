import { readFile } from "node:fs/promises";

import { NextResponse } from "next/server";

import { getEnvironment, getPublicEnvironment } from "@/config/env";
import { getAuthorizationContext } from "@/features/authorization/application/context";
import { hasPublicMediaReference } from "@/features/media/domain/references";
import { getMediaStorage } from "@/features/media/infrastructure/storage";
import { getPrisma } from "@/server/database/prisma";

export async function GET(
  _request: Request,
  context: { params: Promise<{ storageKey: string }> },
) {
  if (getEnvironment().media.provider !== "local")
    return new NextResponse(null, { status: 404 });
  const { storageKey } = await context.params;
  const asset = await getPrisma().mediaAsset.findUnique({
    where: { storageKey },
    select: {
      mimeType: true,
      status: true,
      _count: {
        select: {
          courseCovers: { where: { status: "PUBLISHED" } },
          instructorProfiles: { where: { status: "PUBLISHED" } },
          branchCovers: { where: { status: "PUBLISHED" } },
          galleryItems: { where: { course: { status: "PUBLISHED" } } },
          placementQuestions: {
            where: { test: { status: "PUBLISHED" } },
          },
          placementVersionQuestions: true,
        },
      },
    },
  });
  if (!asset || asset.status !== "READY")
    return new NextResponse(null, { status: 404 });
  const isPublic = hasPublicMediaReference(
    asset._count,
    getPublicEnvironment().publicBranchesEnabled,
  );
  if (!isPublic) {
    const authorization = await getAuthorizationContext();
    if (!authorization?.permissions.has("media.view"))
      return new NextResponse(null, { status: 404 });
  }
  const localPath = getMediaStorage().resolveLocalPath?.(storageKey);
  if (!localPath) return new NextResponse(null, { status: 404 });
  try {
    const body = await readFile(localPath);
    return new NextResponse(body, {
      headers: {
        "Content-Type": asset.mimeType,
        "Cache-Control": isPublic
          ? "public, max-age=3600"
          : "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
