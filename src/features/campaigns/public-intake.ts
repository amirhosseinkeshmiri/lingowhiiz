import "server-only";

import { timingSafeEqual } from "node:crypto";
import { getEnvironment } from "@/config/env";
import { derivePrivateIdentifier } from "@/features/auth/domain/crypto";
import {
  consumeOtp,
  requestPhoneVerification,
} from "@/features/auth/application/service";
import type { SmsProvider } from "@/features/auth/infrastructure/sms";
import { z } from "zod";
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
  const validName =
    /^(?:(?=[\p{Script=Arabic}\p{Script=Latin}])\p{L}\p{M}*)+(?:[ ‌'’-](?:(?=[\p{Script=Arabic}\p{Script=Latin}])\p{L}\p{M}*)+)*$/u;
  if (
    !validName.test(names.join(" ")) ||
    firstName.length > 60 ||
    lastName.length > 60
  )
    throw new ValidationError(
      "لطفاً نام خود را با حروف فارسی یا انگلیسی وارد کنید.",
    );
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

type Participation = ReturnType<typeof parseParticipation>;
type RequestContext = { networkIdentity: string; requestId: string };
export type Attempt = {
  challengeId: string;
  campaignId: string;
  signature: string;
};

function signature(
  slug: string,
  campaignId: string,
  challengeId: string,
  data: Participation,
) {
  return derivePrivateIdentifier(
    JSON.stringify([
      slug,
      campaignId,
      challengeId,
      data.normalizedPhoneNumber,
      data.firstName,
      data.lastName,
    ]),
    getEnvironment().auth.otpHashSecret,
    "campaign-attempt",
  );
}

function validateAttempt(slug: string, data: Participation, attempt: Attempt) {
  if (
    !z.uuid().safeParse(attempt?.challengeId).success ||
    !z.uuid().safeParse(attempt.campaignId).success ||
    typeof attempt.signature !== "string" ||
    !/^[a-f0-9]{64}$/.test(attempt.signature) ||
    !timingSafeEqual(
      Buffer.from(attempt.signature),
      Buffer.from(
        signature(slug, attempt.campaignId, attempt.challengeId, data),
      ),
    )
  )
    throw new ValidationError("درخواست تأیید معتبر نیست. دوباره کد بگیرید.");
}

export async function beginParticipation(
  slug: string,
  data: Participation,
  context: RequestContext & { smsProvider?: SmsProvider },
) {
  const campaign = await getPrisma().campaign.findFirst({
    where: { slug, ...activeCampaign(new Date()) },
    select: { id: true },
  });
  if (!campaign) throw new ValidationError(unavailableMessage);
  const { challengeId, retryAfterSeconds } = await requestPhoneVerification({
    ...context,
    phoneNumber: data.normalizedPhoneNumber,
  });
  return {
    retryAfterSeconds,
    attempt: {
      challengeId,
      campaignId: campaign.id,
      signature: signature(slug, campaign.id, challengeId, data),
    },
  };
}

export async function cancelParticipation(
  slug: string,
  data: Participation,
  attempt: Attempt,
) {
  validateAttempt(slug, data, attempt);
  await getPrisma().otpChallenge.updateMany({
    where: {
      id: attempt.challengeId,
      phoneNumber: data.normalizedPhoneNumber,
      purpose: "PHONE_VERIFICATION",
      consumedAt: null,
      invalidatedAt: null,
    },
    data: { invalidatedAt: new Date() },
  });
}

export async function confirmParticipation(
  slug: string,
  data: Participation,
  attempt: Attempt,
  code: string,
  context: RequestContext,
) {
  validateAttempt(slug, data, attempt);
  return consumeOtp(
    { ...context, phoneNumber: data.normalizedPhoneNumber, code },
    { purpose: "PHONE_VERIFICATION", challengeId: attempt.challengeId },
    async (tx, phoneNumber) => {
      // Serialize with archive and schedule edits before checking the final window.
      await tx.$queryRaw`SELECT id FROM campaigns WHERE id = ${attempt.campaignId}::uuid FOR SHARE`;
      const now = new Date();
      const campaign = await tx.campaign.findFirst({
        where: { id: attempt.campaignId, slug, ...activeCampaign(now) },
        select: { id: true, successMessage: true },
      });
      if (!campaign) throw new ValidationError(unavailableMessage);
      const user = await tx.user.findUnique({
        where: { phoneNumber },
        select: { id: true },
      });
      const { count } = await tx.campaignSubmission.createMany({
        data: {
          ...data,
          campaignId: campaign.id,
          createdAt: now,
          ...(user ? { userId: user.id, linkedAt: now } : {}),
        },
        skipDuplicates: true,
      });
      await tx.auditLog.create({
        data: {
          action: "auth.otp_verification_succeeded",
          entityType: "OtpChallenge",
          entityId: attempt.challengeId,
          requestId: context.requestId,
          metadata: { campaignId: campaign.id },
        },
      });
      return { duplicate: count === 0, message: campaign.successMessage };
    },
  );
}
