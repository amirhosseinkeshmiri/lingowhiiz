-- CreateEnum
CREATE TYPE "PlacementTestStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'INACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "PlacementQuestionType" AS ENUM ('MULTIPLE_CHOICE');

-- CreateEnum
CREATE TYPE "PlacementQuestionStatus" AS ENUM ('ACTIVE', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "PlacementDifficulty" AS ENUM ('BEGINNER', 'ELEMENTARY', 'PRE_INTERMEDIATE', 'INTERMEDIATE', 'UPPER_INTERMEDIATE', 'ADVANCED');

-- CreateEnum
CREATE TYPE "PlacementAttemptStatus" AS ENUM ('STARTED', 'IN_PROGRESS', 'SUBMITTED', 'REVIEW_PENDING', 'COMPLETED', 'EXPIRED', 'ABANDONED');

-- CreateEnum
CREATE TYPE "PlacementReviewStatus" AS ENUM ('NOT_REQUIRED', 'PENDING', 'IN_REVIEW', 'REVIEWED', 'FOLLOW_UP_REQUIRED');

-- CreateTable
CREATE TABLE "placement_skill_categories" (
    "id" UUID NOT NULL,
    "key" VARCHAR(80) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "description" VARCHAR(500),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "placement_skill_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placement_tests" (
    "id" UUID NOT NULL,
    "key" VARCHAR(80) NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "slug" VARCHAR(140) NOT NULL,
    "shortDescription" VARCHAR(420),
    "fullDescription" TEXT,
    "instructions" TEXT,
    "language" VARCHAR(20) NOT NULL DEFAULT 'fa',
    "status" "PlacementTestStatus" NOT NULL DEFAULT 'DRAFT',
    "timeLimitMinutes" INTEGER,
    "attemptLimit" INTEGER,
    "retakeCooldownHours" INTEGER,
    "randomizeQuestions" BOOLEAN NOT NULL DEFAULT false,
    "randomizeOptions" BOOLEAN NOT NULL DEFAULT false,
    "showProgress" BOOLEAN NOT NULL DEFAULT true,
    "allowPreviousNavigation" BOOLEAN NOT NULL DEFAULT true,
    "requireAuthentication" BOOLEAN NOT NULL DEFAULT true,
    "speakingReviewMode" BOOLEAN NOT NULL DEFAULT false,
    "writingReviewMode" BOOLEAN NOT NULL DEFAULT false,
    "activeFrom" TIMESTAMPTZ(3),
    "activeUntil" TIMESTAMPTZ(3),
    "seoTitle" VARCHAR(180),
    "seoDescription" VARCHAR(320),
    "publishedVersionId" UUID,
    "publishedAt" TIMESTAMPTZ(3),
    "archivedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "placement_tests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placement_questions" (
    "id" UUID NOT NULL,
    "testId" UUID NOT NULL,
    "questionType" "PlacementQuestionType" NOT NULL DEFAULT 'MULTIPLE_CHOICE',
    "prompt" TEXT NOT NULL,
    "supportingText" TEXT,
    "mediaId" UUID,
    "skillCategoryId" UUID NOT NULL,
    "difficulty" "PlacementDifficulty" NOT NULL,
    "scoreWeight" INTEGER NOT NULL DEFAULT 1,
    "explanation" TEXT,
    "sortOrder" INTEGER NOT NULL,
    "status" "PlacementQuestionStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "placement_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placement_question_options" (
    "id" UUID NOT NULL,
    "questionId" UUID NOT NULL,
    "label" VARCHAR(20) NOT NULL,
    "content" TEXT NOT NULL,
    "isCorrect" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "placement_question_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placement_level_rules" (
    "id" UUID NOT NULL,
    "testId" UUID NOT NULL,
    "key" VARCHAR(80) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "minimumScore" INTEGER NOT NULL,
    "maximumScore" INTEGER NOT NULL,
    "description" TEXT,
    "recommendationText" TEXT,
    "sortOrder" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "placement_level_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placement_level_recommendations" (
    "levelRuleId" UUID NOT NULL,
    "courseId" UUID NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "placement_level_recommendations_pkey" PRIMARY KEY ("levelRuleId","courseId")
);

-- CreateTable
CREATE TABLE "placement_test_versions" (
    "id" UUID NOT NULL,
    "testId" UUID NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "shortDescription" VARCHAR(420),
    "fullDescription" TEXT,
    "instructions" TEXT NOT NULL,
    "language" VARCHAR(20) NOT NULL,
    "timeLimitMinutes" INTEGER,
    "attemptLimit" INTEGER,
    "retakeCooldownHours" INTEGER,
    "randomizeQuestions" BOOLEAN NOT NULL,
    "randomizeOptions" BOOLEAN NOT NULL,
    "showProgress" BOOLEAN NOT NULL,
    "allowPreviousNavigation" BOOLEAN NOT NULL,
    "requireAuthentication" BOOLEAN NOT NULL,
    "speakingReviewMode" BOOLEAN NOT NULL,
    "writingReviewMode" BOOLEAN NOT NULL,
    "maximumScore" INTEGER NOT NULL,
    "publishedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdByUserId" UUID,

    CONSTRAINT "placement_test_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placement_version_questions" (
    "id" UUID NOT NULL,
    "versionId" UUID NOT NULL,
    "sourceQuestionId" UUID,
    "questionType" "PlacementQuestionType" NOT NULL,
    "prompt" TEXT NOT NULL,
    "supportingText" TEXT,
    "mediaId" UUID,
    "skillCategoryId" UUID NOT NULL,
    "skillKeySnapshot" VARCHAR(80) NOT NULL,
    "skillTitleSnapshot" VARCHAR(160) NOT NULL,
    "difficulty" "PlacementDifficulty" NOT NULL,
    "scoreWeight" INTEGER NOT NULL,
    "explanation" TEXT,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "placement_version_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placement_version_question_options" (
    "id" UUID NOT NULL,
    "questionId" UUID NOT NULL,
    "label" VARCHAR(20) NOT NULL,
    "content" TEXT NOT NULL,
    "isCorrect" BOOLEAN NOT NULL,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "placement_version_question_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placement_version_level_rules" (
    "id" UUID NOT NULL,
    "versionId" UUID NOT NULL,
    "key" VARCHAR(80) NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "minimumScore" INTEGER NOT NULL,
    "maximumScore" INTEGER NOT NULL,
    "description" TEXT,
    "recommendationText" TEXT,
    "sortOrder" INTEGER NOT NULL,

    CONSTRAINT "placement_version_level_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placement_version_recommendations" (
    "levelRuleId" UUID NOT NULL,
    "courseId" UUID NOT NULL,
    "courseTitleSnapshot" VARCHAR(180) NOT NULL,
    "courseSlugSnapshot" VARCHAR(140) NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "placement_version_recommendations_pkey" PRIMARY KEY ("levelRuleId","courseId")
);

-- CreateTable
CREATE TABLE "placement_attempts" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "testId" UUID NOT NULL,
    "testVersionId" UUID NOT NULL,
    "status" "PlacementAttemptStatus" NOT NULL DEFAULT 'STARTED',
    "startedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastActivityAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMPTZ(3),
    "submittedAt" TIMESTAMPTZ(3),
    "completedAt" TIMESTAMPTZ(3),
    "abandonedAt" TIMESTAMPTZ(3),
    "automaticScore" INTEGER,
    "manualScore" INTEGER,
    "score" INTEGER,
    "maximumScore" INTEGER,
    "calculatedLevelKey" VARCHAR(80),
    "calculatedLevelTitle" VARCHAR(160),
    "resultDescription" TEXT,
    "reviewStatus" "PlacementReviewStatus" NOT NULL DEFAULT 'NOT_REQUIRED',
    "requiresSpeakingReview" BOOLEAN NOT NULL DEFAULT false,
    "requiresWritingReview" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "placement_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placement_attempt_answers" (
    "id" UUID NOT NULL,
    "attemptId" UUID NOT NULL,
    "versionQuestionId" UUID NOT NULL,
    "selectedVersionOptionId" UUID,
    "textResponse" TEXT,
    "answeredAt" TIMESTAMPTZ(3),
    "isCorrect" BOOLEAN,
    "awardedScore" INTEGER,
    "maximumScore" INTEGER NOT NULL,
    "skillKeySnapshot" VARCHAR(80) NOT NULL,
    "questionPromptSnapshot" TEXT NOT NULL,
    "selectedOptionSnapshot" TEXT,
    "correctOptionSnapshot" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "placement_attempt_answers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placement_results" (
    "id" UUID NOT NULL,
    "attemptId" UUID NOT NULL,
    "automaticScore" INTEGER NOT NULL,
    "manualScore" INTEGER,
    "totalScore" INTEGER NOT NULL,
    "maximumScore" INTEGER NOT NULL,
    "levelKey" VARCHAR(80) NOT NULL,
    "levelTitle" VARCHAR(160) NOT NULL,
    "description" TEXT,
    "recommendationText" TEXT,
    "recommendationsSnapshot" JSONB,
    "finalizedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "placement_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placement_skill_results" (
    "id" UUID NOT NULL,
    "resultId" UUID NOT NULL,
    "skillCategoryId" UUID,
    "skillKey" VARCHAR(80) NOT NULL,
    "skillTitleSnapshot" VARCHAR(160) NOT NULL,
    "earnedScore" INTEGER NOT NULL,
    "maximumScore" INTEGER NOT NULL,
    "answeredCount" INTEGER NOT NULL,
    "correctCount" INTEGER NOT NULL,
    "incorrectCount" INTEGER NOT NULL,
    "unansweredCount" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "placement_skill_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "placement_attempt_review_notes" (
    "id" UUID NOT NULL,
    "attemptId" UUID NOT NULL,
    "authorUserId" UUID NOT NULL,
    "content" VARCHAR(4000) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "placement_attempt_review_notes_pkey" PRIMARY KEY ("id")
);

-- Cross-field and numeric integrity checks. Cross-row completeness (exactly
-- four options and complete level coverage) is additionally enforced by the
-- serializable publication transaction.
ALTER TABLE "placement_tests" ADD CONSTRAINT "placement_tests_time_limit_check" CHECK ("timeLimitMinutes" IS NULL OR "timeLimitMinutes" > 0);
ALTER TABLE "placement_tests" ADD CONSTRAINT "placement_tests_attempt_limit_check" CHECK ("attemptLimit" IS NULL OR "attemptLimit" > 0);
ALTER TABLE "placement_tests" ADD CONSTRAINT "placement_tests_cooldown_check" CHECK ("retakeCooldownHours" IS NULL OR "retakeCooldownHours" >= 0);
ALTER TABLE "placement_tests" ADD CONSTRAINT "placement_tests_active_window_check" CHECK ("activeUntil" IS NULL OR "activeFrom" IS NULL OR "activeUntil" > "activeFrom");
ALTER TABLE "placement_questions" ADD CONSTRAINT "placement_questions_score_check" CHECK ("scoreWeight" > 0);
ALTER TABLE "placement_questions" ADD CONSTRAINT "placement_questions_sort_check" CHECK ("sortOrder" >= 0);
ALTER TABLE "placement_question_options" ADD CONSTRAINT "placement_options_sort_check" CHECK ("sortOrder" >= 0 AND "sortOrder" < 4);
ALTER TABLE "placement_level_rules" ADD CONSTRAINT "placement_level_rules_range_check" CHECK ("minimumScore" >= 0 AND "maximumScore" >= "minimumScore");
ALTER TABLE "placement_test_versions" ADD CONSTRAINT "placement_versions_number_check" CHECK ("versionNumber" > 0 AND "maximumScore" > 0);
ALTER TABLE "placement_version_questions" ADD CONSTRAINT "placement_version_questions_score_check" CHECK ("scoreWeight" > 0 AND "sortOrder" >= 0);
ALTER TABLE "placement_version_question_options" ADD CONSTRAINT "placement_version_options_sort_check" CHECK ("sortOrder" >= 0 AND "sortOrder" < 4);
ALTER TABLE "placement_version_level_rules" ADD CONSTRAINT "placement_version_level_rules_range_check" CHECK ("minimumScore" >= 0 AND "maximumScore" >= "minimumScore");
ALTER TABLE "placement_attempts" ADD CONSTRAINT "placement_attempts_score_check" CHECK (("automaticScore" IS NULL OR "automaticScore" >= 0) AND ("manualScore" IS NULL OR "manualScore" >= 0) AND ("score" IS NULL OR "score" >= 0) AND ("maximumScore" IS NULL OR "maximumScore" > 0));
ALTER TABLE "placement_attempt_answers" ADD CONSTRAINT "placement_attempt_answers_score_check" CHECK ("maximumScore" > 0 AND ("awardedScore" IS NULL OR ("awardedScore" >= 0 AND "awardedScore" <= "maximumScore")));
ALTER TABLE "placement_results" ADD CONSTRAINT "placement_results_score_check" CHECK ("automaticScore" >= 0 AND ("manualScore" IS NULL OR "manualScore" >= 0) AND "totalScore" >= 0 AND "maximumScore" > 0 AND "totalScore" <= "maximumScore");
ALTER TABLE "placement_skill_results" ADD CONSTRAINT "placement_skill_results_score_check" CHECK ("earnedScore" >= 0 AND "maximumScore" >= 0 AND "earnedScore" <= "maximumScore" AND "answeredCount" >= 0 AND "correctCount" >= 0 AND "incorrectCount" >= 0 AND "unansweredCount" >= 0);

-- CreateIndex
CREATE UNIQUE INDEX "placement_skill_categories_key_key" ON "placement_skill_categories"("key");

-- CreateIndex
CREATE INDEX "placement_skills_active_sort_idx" ON "placement_skill_categories"("isActive", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "placement_tests_key_key" ON "placement_tests"("key");

-- CreateIndex
CREATE UNIQUE INDEX "placement_tests_slug_key" ON "placement_tests"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "placement_tests_publishedVersionId_key" ON "placement_tests"("publishedVersionId");

-- CreateIndex
CREATE UNIQUE INDEX "placement_tests_published_version_test_key" ON "placement_tests"("publishedVersionId", "id");

-- CreateIndex
CREATE INDEX "placement_tests_status_published_idx" ON "placement_tests"("status", "publishedAt");

-- CreateIndex
CREATE INDEX "placement_tests_language_status_idx" ON "placement_tests"("language", "status");

-- CreateIndex
CREATE INDEX "placement_questions_test_status_sort_idx" ON "placement_questions"("testId", "status", "sortOrder");

-- CreateIndex
CREATE INDEX "placement_questions_skill_idx" ON "placement_questions"("skillCategoryId");

-- CreateIndex
CREATE INDEX "placement_questions_media_idx" ON "placement_questions"("mediaId");

-- CreateIndex
CREATE UNIQUE INDEX "placement_questions_test_sort_key" ON "placement_questions"("testId", "sortOrder");

-- CreateIndex
CREATE INDEX "placement_options_question_correct_idx" ON "placement_question_options"("questionId", "isCorrect");

-- CreateIndex
CREATE UNIQUE INDEX "placement_options_question_sort_key" ON "placement_question_options"("questionId", "sortOrder");

-- At most one correct answer exists in a draft. Publication also requires one.
CREATE UNIQUE INDEX "placement_options_one_correct_idx" ON "placement_question_options"("questionId") WHERE "isCorrect" = true;

-- CreateIndex
CREATE INDEX "placement_level_rules_range_idx" ON "placement_level_rules"("testId", "minimumScore", "maximumScore");

-- CreateIndex
CREATE UNIQUE INDEX "placement_level_rules_test_key_key" ON "placement_level_rules"("testId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "placement_level_rules_test_sort_key" ON "placement_level_rules"("testId", "sortOrder");

-- CreateIndex
CREATE INDEX "placement_level_recommendations_course_idx" ON "placement_level_recommendations"("courseId");

-- CreateIndex
CREATE UNIQUE INDEX "placement_level_recommendations_sort_key" ON "placement_level_recommendations"("levelRuleId", "sortOrder");

-- CreateIndex
CREATE INDEX "placement_versions_test_published_idx" ON "placement_test_versions"("testId", "publishedAt");

-- CreateIndex
CREATE UNIQUE INDEX "placement_versions_test_number_key" ON "placement_test_versions"("testId", "versionNumber");

-- CreateIndex
CREATE UNIQUE INDEX "placement_versions_id_test_key" ON "placement_test_versions"("id", "testId");

-- CreateIndex
CREATE INDEX "placement_versions_creator_idx" ON "placement_test_versions"("createdByUserId");

-- CreateIndex
CREATE INDEX "placement_version_questions_skill_idx" ON "placement_version_questions"("versionId", "skillKeySnapshot");

-- CreateIndex
CREATE INDEX "placement_version_questions_media_idx" ON "placement_version_questions"("mediaId");

-- CreateIndex
CREATE UNIQUE INDEX "placement_version_questions_sort_key" ON "placement_version_questions"("versionId", "sortOrder");

-- CreateIndex
CREATE INDEX "placement_version_options_correct_idx" ON "placement_version_question_options"("questionId", "isCorrect");

-- CreateIndex
CREATE UNIQUE INDEX "placement_version_options_sort_key" ON "placement_version_question_options"("questionId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "placement_version_options_id_question_key" ON "placement_version_question_options"("id", "questionId");

-- Published snapshots also retain the one-correct-answer database invariant.
CREATE UNIQUE INDEX "placement_version_options_one_correct_idx" ON "placement_version_question_options"("questionId") WHERE "isCorrect" = true;

-- CreateIndex
CREATE INDEX "placement_version_level_rules_range_idx" ON "placement_version_level_rules"("versionId", "minimumScore", "maximumScore");

-- CreateIndex
CREATE UNIQUE INDEX "placement_version_level_rules_key" ON "placement_version_level_rules"("versionId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "placement_version_level_rules_sort_key" ON "placement_version_level_rules"("versionId", "sortOrder");

-- CreateIndex
CREATE INDEX "placement_version_recommendations_course_idx" ON "placement_version_recommendations"("courseId");

-- CreateIndex
CREATE UNIQUE INDEX "placement_version_recommendations_sort_key" ON "placement_version_recommendations"("levelRuleId", "sortOrder");

-- CreateIndex
CREATE INDEX "placement_attempts_user_started_idx" ON "placement_attempts"("userId", "startedAt");

-- CreateIndex
CREATE INDEX "placement_attempts_test_started_idx" ON "placement_attempts"("testId", "startedAt");

-- CreateIndex
CREATE INDEX "placement_attempts_version_idx" ON "placement_attempts"("testVersionId");

-- CreateIndex
CREATE INDEX "placement_attempts_status_started_idx" ON "placement_attempts"("status", "startedAt");

-- CreateIndex
CREATE INDEX "placement_attempts_review_started_idx" ON "placement_attempts"("reviewStatus", "startedAt");

-- CreateIndex
CREATE INDEX "placement_attempt_answers_attempt_created_idx" ON "placement_attempt_answers"("attemptId", "createdAt");

-- CreateIndex
CREATE INDEX "placement_attempt_answers_selected_option_idx" ON "placement_attempt_answers"("selectedVersionOptionId");

-- CreateIndex
CREATE UNIQUE INDEX "placement_attempt_answers_attempt_question_key" ON "placement_attempt_answers"("attemptId", "versionQuestionId");

-- CreateIndex
CREATE UNIQUE INDEX "placement_results_attemptId_key" ON "placement_results"("attemptId");

-- CreateIndex
CREATE INDEX "placement_results_level_finalized_idx" ON "placement_results"("levelKey", "finalizedAt");

-- CreateIndex
CREATE INDEX "placement_skill_results_result_sort_idx" ON "placement_skill_results"("resultId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "placement_skill_results_result_skill_key" ON "placement_skill_results"("resultId", "skillKey");

-- CreateIndex
CREATE INDEX "placement_review_notes_attempt_created_idx" ON "placement_attempt_review_notes"("attemptId", "createdAt");

-- CreateIndex
CREATE INDEX "placement_review_notes_author_created_idx" ON "placement_attempt_review_notes"("authorUserId", "createdAt");

-- AddForeignKey
ALTER TABLE "placement_tests" ADD CONSTRAINT "placement_tests_publishedVersionId_id_fkey" FOREIGN KEY ("publishedVersionId", "id") REFERENCES "placement_test_versions"("id", "testId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_questions" ADD CONSTRAINT "placement_questions_testId_fkey" FOREIGN KEY ("testId") REFERENCES "placement_tests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_questions" ADD CONSTRAINT "placement_questions_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_questions" ADD CONSTRAINT "placement_questions_skillCategoryId_fkey" FOREIGN KEY ("skillCategoryId") REFERENCES "placement_skill_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_question_options" ADD CONSTRAINT "placement_question_options_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "placement_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_level_rules" ADD CONSTRAINT "placement_level_rules_testId_fkey" FOREIGN KEY ("testId") REFERENCES "placement_tests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_level_recommendations" ADD CONSTRAINT "placement_level_recommendations_levelRuleId_fkey" FOREIGN KEY ("levelRuleId") REFERENCES "placement_level_rules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_level_recommendations" ADD CONSTRAINT "placement_level_recommendations_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "courses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_test_versions" ADD CONSTRAINT "placement_test_versions_testId_fkey" FOREIGN KEY ("testId") REFERENCES "placement_tests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_test_versions" ADD CONSTRAINT "placement_test_versions_createdByUserId_fkey" FOREIGN KEY ("createdByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_version_questions" ADD CONSTRAINT "placement_version_questions_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "placement_test_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_version_questions" ADD CONSTRAINT "placement_version_questions_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_version_questions" ADD CONSTRAINT "placement_version_questions_skillCategoryId_fkey" FOREIGN KEY ("skillCategoryId") REFERENCES "placement_skill_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_version_question_options" ADD CONSTRAINT "placement_version_question_options_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "placement_version_questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_version_level_rules" ADD CONSTRAINT "placement_version_level_rules_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "placement_test_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_version_recommendations" ADD CONSTRAINT "placement_version_recommendations_levelRuleId_fkey" FOREIGN KEY ("levelRuleId") REFERENCES "placement_version_level_rules"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_version_recommendations" ADD CONSTRAINT "placement_version_recommendations_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "courses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_attempts" ADD CONSTRAINT "placement_attempts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_attempts" ADD CONSTRAINT "placement_attempts_testId_fkey" FOREIGN KEY ("testId") REFERENCES "placement_tests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_attempts" ADD CONSTRAINT "placement_attempts_testVersionId_testId_fkey" FOREIGN KEY ("testVersionId", "testId") REFERENCES "placement_test_versions"("id", "testId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_attempt_answers" ADD CONSTRAINT "placement_attempt_answers_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "placement_attempts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_attempt_answers" ADD CONSTRAINT "placement_attempt_answers_versionQuestionId_fkey" FOREIGN KEY ("versionQuestionId") REFERENCES "placement_version_questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_attempt_answers" ADD CONSTRAINT "placement_attempt_answers_selectedVersionOptionId_versionQuestionId_fkey" FOREIGN KEY ("selectedVersionOptionId", "versionQuestionId") REFERENCES "placement_version_question_options"("id", "questionId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_results" ADD CONSTRAINT "placement_results_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "placement_attempts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_skill_results" ADD CONSTRAINT "placement_skill_results_resultId_fkey" FOREIGN KEY ("resultId") REFERENCES "placement_results"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_skill_results" ADD CONSTRAINT "placement_skill_results_skillCategoryId_fkey" FOREIGN KEY ("skillCategoryId") REFERENCES "placement_skill_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_attempt_review_notes" ADD CONSTRAINT "placement_attempt_review_notes_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "placement_attempts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "placement_attempt_review_notes" ADD CONSTRAINT "placement_attempt_review_notes_authorUserId_fkey" FOREIGN KEY ("authorUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
