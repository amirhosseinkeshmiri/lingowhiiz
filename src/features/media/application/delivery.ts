import "server-only";

import { getPublicEnvironment } from "@/config/env";
import { getAuthorizationContext } from "@/features/authorization/application/context";
import { getPrisma } from "@/server/database/prisma";
import { activeCampaign } from "@/features/campaigns/public-intake";

import { hasPublicMediaReference } from "../domain/references";
import { createMediaFileResponse } from "../infrastructure/delivery";
import {
  getMediaStorage,
  isValidMediaStorageKey,
} from "../infrastructure/storage";

export async function deliverMedia(storageKey: string) {
  if (!isValidMediaStorageKey(storageKey)) return null;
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
          placementQuestions: { where: { test: { status: "PUBLISHED" } } },
          placementVersionQuestions: true,
          courseLanguageImages: true,
        },
      },
    },
  });
  if (!asset || asset.status !== "READY") return null;
  const isPublic = hasPublicMediaReference(
    asset._count,
    getPublicEnvironment().publicBranchesEnabled,
  );
  if (!isPublic) {
    const campaign = await getPrisma().campaign.findFirst({
      where: {
        ...activeCampaign(new Date()),
        OR: [
          { desktopHeroMedia: { storageKey } },
          { mobileHeroMedia: { storageKey } },
        ],
      },
      select: { id: true },
    });
    if (!campaign) {
      const authorization = await getAuthorizationContext();
      if (!authorization?.permissions.has("media.view")) return null;
    }
  }
  return createMediaFileResponse({
    storage: getMediaStorage(),
    storageKey,
    mimeType: asset.mimeType,
    isPublic,
  });
}
