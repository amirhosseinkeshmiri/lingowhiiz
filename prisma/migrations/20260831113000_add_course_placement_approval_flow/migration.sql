-- Additive transition for the simplified course and placement approval flow.
-- Existing course rows intentionally remain valid until an administrator
-- supplies the new description, price, and placement range.

CREATE TYPE "PlacementApprovalStatus" AS ENUM ('PENDING_CONFIRMATION', 'APPROVED');

ALTER TABLE "courses"
  ADD COLUMN "descriptionDocument" JSONB,
  ADD COLUMN "placementScoreMin" INTEGER,
  ADD COLUMN "placementScoreMax" INTEGER,
  ADD COLUMN "priceRial" BIGINT;

ALTER TABLE "courses"
  ADD CONSTRAINT "courses_placement_range_pair_check"
    CHECK (
      ("placementScoreMin" IS NULL AND "placementScoreMax" IS NULL)
      OR
      ("placementScoreMin" IS NOT NULL AND "placementScoreMax" IS NOT NULL)
    ),
  ADD CONSTRAINT "courses_placement_range_values_check"
    CHECK (
      "placementScoreMin" IS NULL
      OR ("placementScoreMin" >= 0 AND "placementScoreMax" >= "placementScoreMin")
    ),
  ADD CONSTRAINT "courses_price_rial_check"
    CHECK ("priceRial" IS NULL OR "priceRial" >= 0);

CREATE TABLE "placement_approval_requests" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "placementAttemptId" UUID NOT NULL,
  "suggestedCourseId" UUID NOT NULL,
  "score" INTEGER NOT NULL,
  "status" "PlacementApprovalStatus" NOT NULL DEFAULT 'PENDING_CONFIRMATION',
  "approvedAt" TIMESTAMPTZ(3),
  "approvedByUserId" UUID,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,

  CONSTRAINT "placement_approval_requests_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "placement_approval_requests_score_check" CHECK ("score" >= 0),
  CONSTRAINT "placement_approval_requests_approval_fields_check"
    CHECK (
      ("status" = 'PENDING_CONFIRMATION' AND "approvedAt" IS NULL AND "approvedByUserId" IS NULL)
      OR
      ("status" = 'APPROVED' AND "approvedAt" IS NOT NULL AND "approvedByUserId" IS NOT NULL)
    )
);

CREATE UNIQUE INDEX "placement_approval_requests_placementAttemptId_key"
  ON "placement_approval_requests"("placementAttemptId");
CREATE INDEX "placement_approval_requests_status_created_idx"
  ON "placement_approval_requests"("status", "createdAt");
CREATE INDEX "placement_approval_requests_user_created_idx"
  ON "placement_approval_requests"("userId", "createdAt");
CREATE INDEX "placement_approval_requests_course_idx"
  ON "placement_approval_requests"("suggestedCourseId");
CREATE INDEX "placement_approval_requests_approver_idx"
  ON "placement_approval_requests"("approvedByUserId");

ALTER TABLE "placement_approval_requests"
  ADD CONSTRAINT "placement_approval_requests_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "placement_approval_requests_placementAttemptId_fkey"
    FOREIGN KEY ("placementAttemptId") REFERENCES "placement_attempts"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "placement_approval_requests_suggestedCourseId_fkey"
    FOREIGN KEY ("suggestedCourseId") REFERENCES "courses"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "placement_approval_requests_approvedByUserId_fkey"
    FOREIGN KEY ("approvedByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
