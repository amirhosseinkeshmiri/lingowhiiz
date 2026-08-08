-- CreateEnum
CREATE TYPE "ContactStatus" AS ENUM ('NEW', 'OPEN', 'IN_PROGRESS', 'WAITING_FOR_USER', 'RESOLVED', 'SPAM', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ContactPriority" AS ENUM ('LOW', 'NORMAL', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "ContactPreferredMethod" AS ENUM ('PHONE', 'SMS', 'EMAIL', 'NO_PREFERENCE');

-- CreateTable
CREATE TABLE "contact_submissions" (
    "id" UUID NOT NULL,
    "userId" UUID,
    "courseId" UUID,
    "assignedToUserId" UUID,
    "fullName" VARCHAR(160) NOT NULL,
    "normalizedPhoneNumber" VARCHAR(16) NOT NULL,
    "normalizedEmail" VARCHAR(254),
    "subject" VARCHAR(160) NOT NULL,
    "message" TEXT NOT NULL,
    "preferredContactMethod" "ContactPreferredMethod" NOT NULL,
    "courseTitleSnapshot" VARCHAR(180),
    "sourcePage" VARCHAR(300) NOT NULL,
    "utmSource" VARCHAR(160),
    "utmMedium" VARCHAR(160),
    "utmCampaign" VARCHAR(160),
    "utmTerm" VARCHAR(160),
    "utmContent" VARCHAR(160),
    "deduplicationHash" VARCHAR(128) NOT NULL,
    "status" "ContactStatus" NOT NULL DEFAULT 'NEW',
    "priority" "ContactPriority" NOT NULL DEFAULT 'NORMAL',
    "submittedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "firstRespondedAt" TIMESTAMPTZ(3),
    "resolvedAt" TIMESTAMPTZ(3),
    "spamMarkedAt" TIMESTAMPTZ(3),
    "archivedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "contact_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contact_internal_notes" (
    "id" UUID NOT NULL,
    "contactSubmissionId" UUID NOT NULL,
    "authorUserId" UUID,
    "authorLabelSnapshot" VARCHAR(160) NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contact_internal_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contact_status_history" (
    "id" UUID NOT NULL,
    "contactSubmissionId" UUID NOT NULL,
    "previousStatus" "ContactStatus",
    "newStatus" "ContactStatus" NOT NULL,
    "actorUserId" UUID,
    "actorLabelSnapshot" VARCHAR(160),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contact_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contact_assignment_history" (
    "id" UUID NOT NULL,
    "contactSubmissionId" UUID NOT NULL,
    "previousAssigneeUserId" UUID,
    "newAssigneeUserId" UUID,
    "actorUserId" UUID,
    "previousAssigneeLabelSnapshot" VARCHAR(160),
    "newAssigneeLabelSnapshot" VARCHAR(160),
    "actorLabelSnapshot" VARCHAR(160) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contact_assignment_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "contact_submissions_status_submitted_at_idx" ON "contact_submissions"("status", "submittedAt");

-- CreateIndex
CREATE INDEX "contact_submissions_priority_submitted_at_idx" ON "contact_submissions"("priority", "submittedAt");

-- CreateIndex
CREATE INDEX "contact_submissions_assignee_status_submitted_idx" ON "contact_submissions"("assignedToUserId", "status", "submittedAt");

-- CreateIndex
CREATE INDEX "contact_submissions_user_submitted_at_idx" ON "contact_submissions"("userId", "submittedAt");

-- CreateIndex
CREATE INDEX "contact_submissions_course_submitted_at_idx" ON "contact_submissions"("courseId", "submittedAt");

-- CreateIndex
CREATE INDEX "contact_submissions_submitted_at_idx" ON "contact_submissions"("submittedAt");

-- CreateIndex
CREATE INDEX "contact_submissions_phone_idx" ON "contact_submissions"("normalizedPhoneNumber");

-- CreateIndex
CREATE INDEX "contact_submissions_email_idx" ON "contact_submissions"("normalizedEmail");

-- CreateIndex
CREATE INDEX "contact_submissions_dedup_submitted_idx" ON "contact_submissions"("deduplicationHash", "submittedAt");

-- CreateIndex
CREATE INDEX "contact_notes_submission_created_at_idx" ON "contact_internal_notes"("contactSubmissionId", "createdAt");

-- CreateIndex
CREATE INDEX "contact_notes_author_created_at_idx" ON "contact_internal_notes"("authorUserId", "createdAt");

-- CreateIndex
CREATE INDEX "contact_status_history_submission_created_idx" ON "contact_status_history"("contactSubmissionId", "createdAt");

-- CreateIndex
CREATE INDEX "contact_status_history_actor_created_idx" ON "contact_status_history"("actorUserId", "createdAt");

-- CreateIndex
CREATE INDEX "contact_assignment_history_submission_created_idx" ON "contact_assignment_history"("contactSubmissionId", "createdAt");

-- CreateIndex
CREATE INDEX "contact_assignment_history_actor_created_idx" ON "contact_assignment_history"("actorUserId", "createdAt");

-- AddForeignKey
ALTER TABLE "contact_submissions" ADD CONSTRAINT "contact_submissions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contact_submissions" ADD CONSTRAINT "contact_submissions_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "courses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contact_submissions" ADD CONSTRAINT "contact_submissions_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contact_internal_notes" ADD CONSTRAINT "contact_internal_notes_contactSubmissionId_fkey" FOREIGN KEY ("contactSubmissionId") REFERENCES "contact_submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contact_internal_notes" ADD CONSTRAINT "contact_internal_notes_authorUserId_fkey" FOREIGN KEY ("authorUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contact_status_history" ADD CONSTRAINT "contact_status_history_contactSubmissionId_fkey" FOREIGN KEY ("contactSubmissionId") REFERENCES "contact_submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contact_status_history" ADD CONSTRAINT "contact_status_history_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contact_assignment_history" ADD CONSTRAINT "contact_assignment_history_contactSubmissionId_fkey" FOREIGN KEY ("contactSubmissionId") REFERENCES "contact_submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contact_assignment_history" ADD CONSTRAINT "contact_assignment_history_previousAssigneeUserId_fkey" FOREIGN KEY ("previousAssigneeUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contact_assignment_history" ADD CONSTRAINT "contact_assignment_history_newAssigneeUserId_fkey" FOREIGN KEY ("newAssigneeUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contact_assignment_history" ADD CONSTRAINT "contact_assignment_history_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Domain checks that Prisma cannot express
ALTER TABLE "contact_submissions"
  ADD CONSTRAINT "contact_submissions_phone_format_check"
    CHECK ("normalizedPhoneNumber" ~ '^\+989[0-9]{9}$'),
  ADD CONSTRAINT "contact_submissions_email_normalized_check"
    CHECK ("normalizedEmail" IS NULL OR "normalizedEmail" = lower(btrim("normalizedEmail"))),
  ADD CONSTRAINT "contact_submissions_name_length_check"
    CHECK (char_length("fullName") BETWEEN 2 AND 160),
  ADD CONSTRAINT "contact_submissions_subject_length_check"
    CHECK (char_length("subject") BETWEEN 3 AND 160),
  ADD CONSTRAINT "contact_submissions_message_length_check"
    CHECK (char_length("message") BETWEEN 10 AND 5000),
  ADD CONSTRAINT "contact_submissions_source_path_check"
    CHECK ("sourcePage" LIKE '/%' AND "sourcePage" NOT LIKE '//%' AND "sourcePage" NOT LIKE '%?%' AND "sourcePage" NOT LIKE '%#%'),
  ADD CONSTRAINT "contact_submissions_preferred_email_check"
    CHECK ("preferredContactMethod" <> 'EMAIL' OR "normalizedEmail" IS NOT NULL),
  ADD CONSTRAINT "contact_submissions_resolved_timestamp_check"
    CHECK (("status" = 'RESOLVED') = ("resolvedAt" IS NOT NULL)),
  ADD CONSTRAINT "contact_submissions_spam_timestamp_check"
    CHECK (("status" = 'SPAM') = ("spamMarkedAt" IS NOT NULL)),
  ADD CONSTRAINT "contact_submissions_archived_timestamp_check"
    CHECK (("status" = 'ARCHIVED') = ("archivedAt" IS NOT NULL)),
  ADD CONSTRAINT "contact_submissions_timeline_check"
    CHECK (
      ("firstRespondedAt" IS NULL OR "firstRespondedAt" >= "submittedAt") AND
      ("resolvedAt" IS NULL OR "resolvedAt" >= "submittedAt") AND
      ("spamMarkedAt" IS NULL OR "spamMarkedAt" >= "submittedAt") AND
      ("archivedAt" IS NULL OR "archivedAt" >= "submittedAt")
    );

ALTER TABLE "contact_internal_notes"
  ADD CONSTRAINT "contact_internal_notes_content_length_check"
    CHECK (char_length("content") BETWEEN 2 AND 4000);

ALTER TABLE "contact_status_history"
  ADD CONSTRAINT "contact_status_history_real_change_check"
    CHECK ("previousStatus" IS NULL OR "previousStatus" <> "newStatus");

ALTER TABLE "contact_assignment_history"
  ADD CONSTRAINT "contact_assignment_history_real_change_check"
    CHECK ("previousAssigneeUserId" IS DISTINCT FROM "newAssigneeUserId");
