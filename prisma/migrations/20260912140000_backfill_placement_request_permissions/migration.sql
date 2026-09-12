-- Backfill Placement approval permissions introduced in application RBAC.
-- This is intentionally idempotent for databases where seed synchronization
-- has already created either permission or grant.
INSERT INTO "permissions" ("id", "key", "label", "createdAt", "updatedAt") VALUES
  (gen_random_uuid(), 'placement_requests.view', 'مشاهده درخواست‌های تأیید دوره', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'placement_requests.approve', 'تأیید دوره پیشنهادی', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO UPDATE SET
  "label" = EXCLUDED."label",
  "updatedAt" = CURRENT_TIMESTAMP;

INSERT INTO "role_permissions" ("roleId", "permissionId", "grantedAt")
SELECT r."id", p."id", CURRENT_TIMESTAMP
FROM "roles" r
CROSS JOIN "permissions" p
WHERE r."key" IN (
  'placement_test_manager',
  'administrator',
  'super_administrator'
)
  AND p."key" IN (
    'placement_requests.view',
    'placement_requests.approve'
  )
ON CONFLICT ("roleId", "permissionId") DO NOTHING;
