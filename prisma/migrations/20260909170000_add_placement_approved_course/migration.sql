ALTER TABLE "placement_approval_requests" ADD COLUMN "approvedCourseId" UUID;

-- Historical approved rows have no recorded interview override. Preserve the
-- only defensible decision by copying their original suggestion as the initial
-- approved course; pending rows remain null until an explicit admin decision.
UPDATE "placement_approval_requests"
SET "approvedCourseId" = "suggestedCourseId"
WHERE "status" = 'APPROVED' AND "approvedCourseId" IS NULL;

CREATE INDEX "placement_approval_requests_approved_course_idx"
ON "placement_approval_requests"("approvedCourseId");

ALTER TABLE "placement_approval_requests"
ADD CONSTRAINT "placement_approval_requests_approvedCourseId_fkey"
FOREIGN KEY ("approvedCourseId") REFERENCES "courses"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
