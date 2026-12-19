CREATE TYPE "CampaignSubmissionStatus" AS ENUM ('NEW', 'CONTACTED', 'REGISTERED');

CREATE TABLE "campaigns" (
  "id" UUID NOT NULL,
  "internalName" VARCHAR(160) NOT NULL,
  "slug" VARCHAR(120) NOT NULL,
  "publicationStatus" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
  "startsAt" TIMESTAMPTZ(3),
  "endsAt" TIMESTAMPTZ(3),
  "desktopHeroMediaId" UUID,
  "mobileHeroMediaId" UUID,
  "pageTitle" TEXT,
  "headline" TEXT,
  "offerText" TEXT,
  "description" TEXT,
  "formTitle" TEXT,
  "submitButtonText" TEXT,
  "successMessage" TEXT,
  "endedMessage" TEXT,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  "publishedAt" TIMESTAMPTZ(3),
  "archivedAt" TIMESTAMPTZ(3),
  CONSTRAINT "campaigns_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "campaigns_schedule_check" CHECK ("startsAt" IS NULL OR "endsAt" IS NULL OR "startsAt" < "endsAt"),
  CONSTRAINT "campaigns_desktopHeroMediaId_fkey" FOREIGN KEY ("desktopHeroMediaId") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "campaigns_mobileHeroMediaId_fkey" FOREIGN KEY ("mobileHeroMediaId") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "campaign_submissions" (
  "id" UUID NOT NULL,
  "campaignId" UUID NOT NULL,
  "userId" UUID,
  "normalizedPhoneNumber" VARCHAR(16) NOT NULL,
  "firstName" VARCHAR(60) NOT NULL,
  "lastName" VARCHAR(60) NOT NULL,
  "age" INTEGER,
  "gender" TEXT,
  "status" "CampaignSubmissionStatus" NOT NULL DEFAULT 'NEW',
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  "linkedAt" TIMESTAMPTZ(3),
  "statusChangedAt" TIMESTAMPTZ(3),
  CONSTRAINT "campaign_submissions_pkey" PRIMARY KEY ("id"),
  -- The application normalizes input; this validates the stored canonical output.
  CONSTRAINT "campaign_submissions_phone_check" CHECK ("normalizedPhoneNumber" COLLATE "C" ~ '^[+]989[0-9]{9}$'),
  CONSTRAINT "campaign_submissions_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "campaigns"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "campaign_submissions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "campaigns_slug_key" ON "campaigns"("slug");
CREATE INDEX "campaigns_publication_window_idx" ON "campaigns"("publicationStatus", "startsAt", "endsAt");
CREATE INDEX "campaigns_desktop_hero_idx" ON "campaigns"("desktopHeroMediaId");
CREATE INDEX "campaigns_mobile_hero_idx" ON "campaigns"("mobileHeroMediaId");

CREATE UNIQUE INDEX "campaign_submissions_campaign_phone_key" ON "campaign_submissions"("campaignId", "normalizedPhoneNumber");
CREATE INDEX "campaign_submissions_campaign_created_idx" ON "campaign_submissions"("campaignId", "createdAt", "id");
CREATE INDEX "campaign_submissions_campaign_status_idx" ON "campaign_submissions"("campaignId", "status", "createdAt", "id");
CREATE INDEX "campaign_submissions_user_created_idx" ON "campaign_submissions"("userId", "createdAt", "id");
CREATE INDEX "campaign_submissions_phone_user_idx" ON "campaign_submissions"("normalizedPhoneNumber", "userId");

INSERT INTO "permissions" ("id", "key", "label", "createdAt", "updatedAt") VALUES
  (gen_random_uuid(), 'campaigns.view', 'مشاهده کمپین‌ها و شرکت‌کنندگان', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'campaigns.manage', 'مدیریت کمپین‌ها و وضعیت پیگیری', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'campaigns.export', 'خروجی اکسل شرکت‌کنندگان کمپین', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;
