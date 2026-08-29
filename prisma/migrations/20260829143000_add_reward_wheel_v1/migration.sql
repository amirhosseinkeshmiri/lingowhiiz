-- CreateEnum
CREATE TYPE "RewardSpinPolicy" AS ENUM ('ONCE_PER_USER');
CREATE TYPE "RewardPrizeType" AS ENUM ('DISCOUNT_PERCENT', 'DISCOUNT_FIXED', 'FREE_CONSULTATION', 'CUSTOM', 'NONE');
CREATE TYPE "RewardFulfillmentStatus" AS ENUM ('NOT_APPLICABLE', 'AWARDED', 'FULFILLED', 'CANCELLED');

-- CreateTable
CREATE TABLE "reward_wheels" (
    "id" UUID NOT NULL,
    "internalName" VARCHAR(160) NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "publicDescription" VARCHAR(500) NOT NULL,
    "status" "PublicationStatus" NOT NULL DEFAULT 'DRAFT',
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "startsAt" TIMESTAMPTZ(3),
    "endsAt" TIMESTAMPTZ(3),
    "spinPolicy" "RewardSpinPolicy" NOT NULL DEFAULT 'ONCE_PER_USER',
    "ctaLabel" VARCHAR(80) NOT NULL DEFAULT 'گردونه را بچرخان',
    "resultHelpText" VARCHAR(500),
    "publishedAt" TIMESTAMPTZ(3),
    "archivedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "reward_wheels_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "reward_wheels_campaign_window_check" CHECK ("endsAt" IS NULL OR "startsAt" IS NULL OR "endsAt" > "startsAt")
);

CREATE TABLE "reward_prizes" (
    "id" UUID NOT NULL,
    "internalName" VARCHAR(160) NOT NULL,
    "publicTitle" VARCHAR(120) NOT NULL,
    "shortDescription" VARCHAR(500),
    "type" "RewardPrizeType" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "value" DECIMAL(14,2),
    "unit" VARCHAR(40),
    "stock" INTEGER,
    "expiresAfterDays" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "reward_prizes_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "reward_prizes_stock_check" CHECK ("stock" IS NULL OR "stock" >= 0),
    CONSTRAINT "reward_prizes_expiration_check" CHECK ("expiresAfterDays" IS NULL OR "expiresAfterDays" > 0),
    CONSTRAINT "reward_prizes_value_check" CHECK ("value" IS NULL OR "value" >= 0)
);

CREATE TABLE "reward_wheel_segments" (
    "id" UUID NOT NULL,
    "wheelId" UUID NOT NULL,
    "prizeId" UUID NOT NULL,
    "label" VARCHAR(40) NOT NULL,
    "icon" VARCHAR(12),
    "weight" DECIMAL(12,4) NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "reward_wheel_segments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "reward_segments_weight_check" CHECK ("weight" > 0),
    CONSTRAINT "reward_segments_sort_check" CHECK ("sortOrder" >= 0)
);

CREATE TABLE "reward_wheel_spins" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "wheelId" UUID NOT NULL,
    "segmentId" UUID NOT NULL,
    "prizeId" UUID NOT NULL,
    "segmentLabelSnapshot" VARCHAR(40) NOT NULL,
    "segmentWeightSnapshot" DECIMAL(12,4) NOT NULL,
    "prizeTitleSnapshot" VARCHAR(120) NOT NULL,
    "prizeDescriptionSnapshot" VARCHAR(500),
    "prizeTypeSnapshot" "RewardPrizeType" NOT NULL,
    "prizeValueSnapshot" DECIMAL(14,2),
    "prizeUnitSnapshot" VARCHAR(40),
    "fulfillmentStatus" "RewardFulfillmentStatus" NOT NULL,
    "spunAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fulfilledAt" TIMESTAMPTZ(3),
    "cancelledAt" TIMESTAMPTZ(3),
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    CONSTRAINT "reward_wheel_spins_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "reward_wheels_slug_key" ON "reward_wheels"("slug");
CREATE UNIQUE INDEX "reward_wheels_single_published_key" ON "reward_wheels" ((1)) WHERE "status" = 'PUBLISHED';
CREATE INDEX "reward_wheels_public_state_idx" ON "reward_wheels"("status", "isActive", "startsAt", "endsAt");
CREATE INDEX "reward_prizes_active_type_idx" ON "reward_prizes"("isActive", "type");
CREATE UNIQUE INDEX "reward_segments_wheel_sort_key" ON "reward_wheel_segments"("wheelId", "sortOrder");
CREATE INDEX "reward_segments_wheel_active_sort_idx" ON "reward_wheel_segments"("wheelId", "isActive", "sortOrder");
CREATE INDEX "reward_segments_prize_id_idx" ON "reward_wheel_segments"("prizeId");
CREATE UNIQUE INDEX "reward_spins_user_wheel_key" ON "reward_wheel_spins"("userId", "wheelId");
CREATE INDEX "reward_spins_wheel_spun_at_idx" ON "reward_wheel_spins"("wheelId", "spunAt");
CREATE INDEX "reward_spins_prize_status_idx" ON "reward_wheel_spins"("prizeId", "fulfillmentStatus", "spunAt");
CREATE INDEX "reward_spins_user_spun_at_idx" ON "reward_wheel_spins"("userId", "spunAt");

ALTER TABLE "reward_wheel_segments" ADD CONSTRAINT "reward_wheel_segments_wheelId_fkey" FOREIGN KEY ("wheelId") REFERENCES "reward_wheels"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reward_wheel_segments" ADD CONSTRAINT "reward_wheel_segments_prizeId_fkey" FOREIGN KEY ("prizeId") REFERENCES "reward_prizes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reward_wheel_spins" ADD CONSTRAINT "reward_wheel_spins_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reward_wheel_spins" ADD CONSTRAINT "reward_wheel_spins_wheelId_fkey" FOREIGN KEY ("wheelId") REFERENCES "reward_wheels"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reward_wheel_spins" ADD CONSTRAINT "reward_wheel_spins_segmentId_fkey" FOREIGN KEY ("segmentId") REFERENCES "reward_wheel_segments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "reward_wheel_spins" ADD CONSTRAINT "reward_wheel_spins_prizeId_fkey" FOREIGN KEY ("prizeId") REFERENCES "reward_prizes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Register permissions and preserve the established full-access administrator roles.
INSERT INTO "permissions" ("id", "key", "label", "createdAt", "updatedAt") VALUES
  (gen_random_uuid(), 'reward_wheels.view', 'مشاهده گردونه‌ها', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'reward_wheels.create', 'ایجاد گردونه', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'reward_wheels.edit', 'ویرایش گردونه و جایزه‌ها', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'reward_wheels.publish', 'انتشار گردونه', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'reward_wheel_results.view', 'مشاهده نتایج گردونه', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'reward_wheel_results.manage', 'مدیریت تحویل جایزه‌ها', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "role_permissions" ("roleId", "permissionId", "grantedAt")
SELECT roles."id", permissions."id", CURRENT_TIMESTAMP
FROM "roles"
CROSS JOIN "permissions"
WHERE roles."key" IN ('administrator', 'super_administrator')
  AND permissions."key" IN (
    'reward_wheels.view',
    'reward_wheels.create',
    'reward_wheels.edit',
    'reward_wheels.publish',
    'reward_wheel_results.view',
    'reward_wheel_results.manage'
  )
ON CONFLICT ("roleId", "permissionId") DO NOTHING;
