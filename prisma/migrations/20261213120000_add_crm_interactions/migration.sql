CREATE TYPE "CrmInteractionType" AS ENUM ('PHONE', 'SMS', 'WHATSAPP', 'IN_PERSON', 'OTHER');

CREATE TABLE "crm_interactions" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "createdById" UUID NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "occurredAt" TIMESTAMPTZ(3) NOT NULL,
  "type" "CrmInteractionType" NOT NULL,
  "subject" VARCHAR(160),
  "description" VARCHAR(4000) NOT NULL,
  "followUpAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "crm_interactions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "crm_interactions_timeline_idx" ON "crm_interactions"("userId", "occurredAt", "id");
CREATE INDEX "crm_interactions_follow_up_idx" ON "crm_interactions"("userId", "followUpAt");
CREATE INDEX "crm_interactions_recorder_idx" ON "crm_interactions"("createdById");

INSERT INTO "permissions" ("id", "key", "label", "createdAt", "updatedAt") VALUES
  (gen_random_uuid(), 'crm.view', 'مشاهده سوابق ارتباط', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'crm.manage', 'ثبت ارتباط با کاربر', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'crm.export', 'خروجی اکسل سوابق ارتباط', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "role_permissions" ("roleId", "permissionId", "grantedAt")
SELECT r."id", p."id", CURRENT_TIMESTAMP FROM "roles" r CROSS JOIN "permissions" p
WHERE r."key" IN ('administrator', 'super_administrator')
  AND p."key" IN ('crm.view', 'crm.manage', 'crm.export')
ON CONFLICT ("roleId", "permissionId") DO NOTHING;
