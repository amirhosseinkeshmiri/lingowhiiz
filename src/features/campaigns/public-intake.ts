import "server-only";

import type { PrismaClient } from "@prisma/client";
import { getPrisma } from "@/server/database/prisma";
import { normalizeIranianMobile } from "@/features/auth/domain/phone";
import { ValidationError } from "@/server/errors/app-error";

export const unavailableMessage = "این کمپین در حال حاضر در دسترس نیست.";

export function activeCampaign(now: Date) {
  return {
    publicationStatus: "PUBLISHED",
    startsAt: { lte: now },
    endsAt: { gt: now },
  } as const;
}

export function parseParticipation(form: FormData) {
  const rawName = form.get("fullName");
  const mobile = form.get("mobile");
  const names =
    typeof rawName === "string" && rawName.length <= 121
      ? rawName.trim().split(/\s+/u)
      : [];
  const firstName = names[0] ?? "";
  const lastName = names.slice(1).join(" ");
  if (!firstName || !lastName || firstName.length > 60 || lastName.length > 60)
    throw new ValidationError("لطفاً نام و نام خانوادگی خود را وارد کنید.");
  const normalizedPhoneNumber =
    typeof mobile === "string" && mobile.length <= 48
      ? normalizeIranianMobile(mobile)
      : null;
  if (!normalizedPhoneNumber)
    throw new ValidationError("لطفاً شماره موبایل معتبر ایران را وارد کنید.");
  return { firstName, lastName, normalizedPhoneNumber };
}

export function getPublicCampaign(slug: string, now = new Date()) {
  const media = {
    select: {
      storageKey: true,
      altText: true,
      isDecorative: true,
      status: true,
    },
  } as const;
  return getPrisma().campaign.findFirst({
    where: { slug, ...activeCampaign(now) },
    select: {
      pageTitle: true,
      headline: true,
      offerText: true,
      description: true,
      formTitle: true,
      submitButtonText: true,
      desktopHeroMedia: media,
      mobileHeroMedia: media,
    },
  });
}

export function recordParticipation(
  db: PrismaClient,
  slug: string,
  data: ReturnType<typeof parseParticipation>,
  clock = () => new Date(),
) {
  return db.$transaction(async (tx) => {
    // Share the row lock with other submissions and serialize against edits/archive.
    const [row] = await tx.$queryRaw<
      { id: string }[]
    >`SELECT id FROM campaigns WHERE slug = ${slug} FOR SHARE`;
    if (!row) throw new ValidationError(unavailableMessage);
    const now = clock();
    const campaign = await tx.campaign.findFirst({
      where: { id: row.id, slug, ...activeCampaign(now) },
      select: { id: true, successMessage: true },
    });
    if (!campaign) throw new ValidationError(unavailableMessage);
    await tx.campaignSubmission.createMany({
      data: { ...data, campaignId: campaign.id, createdAt: now },
      skipDuplicates: true,
    });
    return campaign.successMessage || "درخواست شما ثبت شد.";
  });
}
