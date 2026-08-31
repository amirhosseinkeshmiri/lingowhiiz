-- Placement Test V2 additive schema. Legacy scoring, level, skill and
-- recommendation structures are intentionally retained for historical reads.

CREATE TYPE "PlacementScoringMode" AS ENUM ('LEGACY', 'NORMALIZED_CORRECT_COUNT');

ALTER TABLE "placement_tests"
  ADD COLUMN "scoringMode" "PlacementScoringMode" NOT NULL DEFAULT 'LEGACY',
  ADD COLUMN "maximumScore" INTEGER;

ALTER TABLE "placement_test_versions"
  ADD COLUMN "scoringMode" "PlacementScoringMode" NOT NULL DEFAULT 'LEGACY';

ALTER TABLE "placement_results"
  ADD COLUMN "correctCount" INTEGER,
  ADD COLUMN "totalQuestions" INTEGER,
  ADD COLUMN "suggestedCourseId" UUID;

ALTER TABLE "placement_questions"
  ALTER COLUMN "skillCategoryId" DROP NOT NULL,
  ALTER COLUMN "difficulty" DROP NOT NULL;

ALTER TABLE "placement_version_questions"
  ALTER COLUMN "skillCategoryId" DROP NOT NULL,
  ALTER COLUMN "skillKeySnapshot" DROP NOT NULL,
  ALTER COLUMN "skillTitleSnapshot" DROP NOT NULL,
  ALTER COLUMN "difficulty" DROP NOT NULL;

ALTER TABLE "placement_tests"
  ADD CONSTRAINT "placement_tests_v2_maximum_score_check"
    CHECK ("maximumScore" IS NULL OR "maximumScore" > 0);

ALTER TABLE "placement_results"
  ADD CONSTRAINT "placement_results_v2_counts_check"
    CHECK (
      ("correctCount" IS NULL AND "totalQuestions" IS NULL)
      OR
      ("correctCount" IS NOT NULL AND "totalQuestions" IS NOT NULL
       AND "totalQuestions" > 0
       AND "correctCount" >= 0
       AND "correctCount" <= "totalQuestions")
    );

CREATE TABLE "placement_test_courses" (
  "id" UUID NOT NULL,
  "placementTestId" UUID NOT NULL,
  "courseId" UUID NOT NULL,
  "scoreMin" INTEGER NOT NULL,
  "scoreMax" INTEGER NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "placement_test_courses_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "placement_test_courses_range_check"
    CHECK ("scoreMin" >= 0 AND "scoreMax" >= "scoreMin")
);

CREATE TABLE "placement_version_courses" (
  "id" UUID NOT NULL,
  "versionId" UUID NOT NULL,
  "courseId" UUID NOT NULL,
  "courseTitleSnapshot" VARCHAR(180) NOT NULL,
  "courseSlugSnapshot" VARCHAR(140) NOT NULL,
  "scoreMin" INTEGER NOT NULL,
  "scoreMax" INTEGER NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "placement_version_courses_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "placement_version_courses_range_check"
    CHECK ("scoreMin" >= 0 AND "scoreMax" >= "scoreMin")
);

CREATE UNIQUE INDEX "placement_test_courses_test_course_key" ON "placement_test_courses"("placementTestId", "courseId");
CREATE UNIQUE INDEX "placement_test_courses_test_sort_key" ON "placement_test_courses"("placementTestId", "sortOrder");
CREATE INDEX "placement_test_courses_range_idx" ON "placement_test_courses"("placementTestId", "scoreMin", "scoreMax");
CREATE INDEX "placement_test_courses_course_idx" ON "placement_test_courses"("courseId");

CREATE UNIQUE INDEX "placement_version_courses_version_course_key" ON "placement_version_courses"("versionId", "courseId");
CREATE UNIQUE INDEX "placement_version_courses_version_sort_key" ON "placement_version_courses"("versionId", "sortOrder");
CREATE INDEX "placement_version_courses_range_idx" ON "placement_version_courses"("versionId", "scoreMin", "scoreMax");
CREATE INDEX "placement_version_courses_course_idx" ON "placement_version_courses"("courseId");
CREATE INDEX "placement_results_suggested_course_idx" ON "placement_results"("suggestedCourseId");

ALTER TABLE "placement_test_courses"
  ADD CONSTRAINT "placement_test_courses_test_fkey" FOREIGN KEY ("placementTestId") REFERENCES "placement_tests"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "placement_test_courses_course_fkey" FOREIGN KEY ("courseId") REFERENCES "courses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "placement_version_courses"
  ADD CONSTRAINT "placement_version_courses_version_fkey" FOREIGN KEY ("versionId") REFERENCES "placement_test_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "placement_version_courses_course_fkey" FOREIGN KEY ("courseId") REFERENCES "courses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "placement_results"
  ADD CONSTRAINT "placement_results_suggested_course_fkey" FOREIGN KEY ("suggestedCourseId") REFERENCES "courses"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
