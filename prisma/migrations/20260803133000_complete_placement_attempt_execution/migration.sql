-- Phase 10: persist attempt delivery order and enforce execution integrity.
-- Deployment precondition: Phase 9 created no production placement_attempt_answers.

ALTER TABLE "placement_attempts"
  ADD COLUMN "currentQuestionOrder" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "placement_attempt_answers"
  ADD COLUMN "testVersionId" UUID NOT NULL,
  ADD COLUMN "displayOrder" INTEGER NOT NULL,
  ADD COLUMN "optionOrder" JSONB NOT NULL;

ALTER TABLE "placement_attempt_answers"
  DROP CONSTRAINT "placement_attempt_answers_attemptId_fkey",
  DROP CONSTRAINT "placement_attempt_answers_versionQuestionId_fkey";

CREATE UNIQUE INDEX "placement_version_questions_id_version_key"
  ON "placement_version_questions"("id", "versionId");
CREATE UNIQUE INDEX "placement_attempts_id_version_key"
  ON "placement_attempts"("id", "testVersionId");
CREATE UNIQUE INDEX "placement_attempt_answers_attempt_display_key"
  ON "placement_attempt_answers"("attemptId", "displayOrder");
CREATE UNIQUE INDEX "placement_attempts_one_active_user_test_key"
  ON "placement_attempts"("userId", "testId")
  WHERE "status" IN ('STARTED', 'IN_PROGRESS', 'SUBMITTED');

CREATE INDEX "placement_attempts_status_expires_idx"
  ON "placement_attempts"("status", "expiresAt");
CREATE INDEX "placement_attempts_user_status_started_idx"
  ON "placement_attempts"("userId", "status", "startedAt");

ALTER TABLE "placement_attempt_answers"
  ADD CONSTRAINT "placement_attempt_answers_attemptId_testVersionId_fkey"
  FOREIGN KEY ("attemptId", "testVersionId")
  REFERENCES "placement_attempts"("id", "testVersionId")
  ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "placement_attempt_answers_versionQuestionId_testVersionId_fkey"
  FOREIGN KEY ("versionQuestionId", "testVersionId")
  REFERENCES "placement_version_questions"("id", "versionId")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "placement_attempts"
  ADD CONSTRAINT "placement_attempts_current_question_order_check"
    CHECK ("currentQuestionOrder" >= 0),
  ADD CONSTRAINT "placement_attempts_expiration_order_check"
    CHECK ("expiresAt" IS NULL OR "expiresAt" > "startedAt"),
  ADD CONSTRAINT "placement_attempts_score_range_check"
    CHECK ("score" IS NULL OR ("score" >= 0 AND "maximumScore" IS NOT NULL AND "score" <= "maximumScore")),
  ADD CONSTRAINT "placement_attempts_completion_order_check"
    CHECK ("completedAt" IS NULL OR "completedAt" >= "startedAt");

ALTER TABLE "placement_attempt_answers"
  ADD CONSTRAINT "placement_attempt_answers_display_order_check" CHECK ("displayOrder" >= 0),
  ADD CONSTRAINT "placement_attempt_answers_score_range_check"
    CHECK ("maximumScore" > 0 AND ("awardedScore" IS NULL OR ("awardedScore" >= 0 AND "awardedScore" <= "maximumScore")));

ALTER TABLE "placement_results"
  ADD CONSTRAINT "placement_results_score_range_check"
    CHECK ("maximumScore" > 0 AND "automaticScore" >= 0 AND "totalScore" >= 0 AND "totalScore" <= "maximumScore");

ALTER TABLE "placement_skill_results"
  ADD CONSTRAINT "placement_skill_results_score_range_check"
    CHECK ("maximumScore" > 0 AND "earnedScore" >= 0 AND "earnedScore" <= "maximumScore"),
  ADD CONSTRAINT "placement_skill_results_count_check"
    CHECK ("answeredCount" >= 0 AND "correctCount" >= 0 AND "incorrectCount" >= 0 AND "unansweredCount" >= 0
      AND "answeredCount" = "correctCount" + "incorrectCount");
