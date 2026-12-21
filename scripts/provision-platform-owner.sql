-- Query Tool. Run each numbered section separately as the authorized DBA.
-- Deploy the owner-aware code and run the reviewed reference seed first.
-- 1. Read-only preflight. Confirm the identity independently and retain the UUID.
-- Canonical value from normalizeIranianMobile("09367537819").
SELECT current_database(), current_user, u.id, u.status, u."phoneNumber",
       ARRAY(SELECT r.key FROM user_roles ur JOIN roles r ON r.id=ur."roleId"
             WHERE ur."userId"=u.id ORDER BY r.key) AS current_roles,
       (SELECT id FROM roles WHERE key='platform_owner') AS owner_role,
       (SELECT count(*) FROM permissions) AS permissions,
       ARRAY(SELECT p.key FROM permissions p WHERE NOT EXISTS (
         SELECT FROM role_permissions rp JOIN roles r ON r.id=rp."roleId"
         WHERE r.key='platform_owner' AND rp."permissionId"=p.id)) AS missing_grants,
       to_regclass('audit_logs') AS audit_table
FROM users u WHERE u."phoneNumber"='+989367537819';

-- 2. Explicit application. Replace the empty string with the confirmed UUID.
-- The empty default fails closed. Never accept a reassigned phone alone.
BEGIN;
DO $apply$
DECLARE
  approved_id uuid := NULLIF('', '')::uuid;
  target_id uuid;
  owner_id uuid;
  assigned timestamptz;
  event_id uuid := gen_random_uuid();
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('authorization.access_management',0));
  SELECT id INTO STRICT target_id FROM users
    WHERE "phoneNumber"='+989367537819' AND status='ACTIVE' FOR UPDATE;
  IF target_id IS DISTINCT FROM approved_id THEN RAISE EXCEPTION 'Confirm stable user ID first'; END IF;
  SELECT id INTO STRICT owner_id FROM roles WHERE key='platform_owner' FOR UPDATE;
  IF NOT EXISTS (SELECT FROM user_roles ur JOIN role_permissions rp USING ("roleId")
      JOIN permissions p ON p.id=rp."permissionId"
      WHERE ur."userId"=target_id AND p.key='dashboard.view')
  THEN RAISE EXCEPTION 'Existing administrator required'; END IF;
  IF (SELECT count(*) FROM permissions WHERE key IN
    ('roles.manage','campaigns.view','campaigns.manage','campaigns.export','media.view','media.upload','crm.view','crm.manage')) <> 8
    OR EXISTS (SELECT FROM permissions p WHERE NOT EXISTS
      (SELECT FROM role_permissions rp WHERE rp."roleId"=owner_id AND rp."permissionId"=p.id))
  THEN RAISE EXCEPTION 'Review and synchronize permission registry first'; END IF;
  INSERT INTO user_roles ("userId","roleId") VALUES(target_id,owner_id)
    ON CONFLICT ("userId","roleId") DO NOTHING RETURNING "assignedAt" INTO assigned;
  IF FOUND THEN
    INSERT INTO audit_logs (id,action,"entityType","entityId",metadata)
      VALUES(event_id,'authorization.owner_provisioned','UserAccess',target_id::text,
        jsonb_build_object('operator',session_user,'roleId',owner_id,'assignedAt',assigned));
    RAISE NOTICE 'Keep this provisioning audit ID for rollback: %',event_id;
  ELSE RAISE NOTICE 'Already assigned. No change or rollback required.'; END IF;
END $apply$;
COMMIT;

-- 3. Verify the assignment, grants and audit after application and reseed.
SELECT u.id,u.status,ur."assignedAt",r.key,
       ARRAY(SELECT p.key FROM role_permissions rp JOIN permissions p ON p.id=rp."permissionId"
             WHERE rp."roleId"=r.id ORDER BY p.key) AS grants,
       a.id AS provisioning_audit_id
FROM users u JOIN user_roles ur ON ur."userId"=u.id JOIN roles r ON r.id=ur."roleId"
LEFT JOIN audit_logs a ON a."entityId"=u.id::text AND a.action='authorization.owner_provisioned'
  AND (a.metadata->>'assignedAt')::timestamptz=ur."assignedAt"
WHERE u."phoneNumber"='+989367537819' AND r.key='platform_owner';

-- 4. Optional rollback ONLY. First provision and verify another active owner.
-- Supply only the audit UUID printed when section 2 inserted the assignment.
-- Preserve the seed role, grants, other assignments and historical audits.
BEGIN;
DO $undo$
DECLARE
  event_id uuid := NULLIF('', '')::uuid;
  event audit_logs%ROWTYPE;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('authorization.access_management',0));
  SELECT * INTO STRICT event FROM audit_logs WHERE id=event_id AND action='authorization.owner_provisioned';
  PERFORM 1 FROM users u JOIN user_roles ur ON ur."userId"=u.id JOIN roles r ON r.id=ur."roleId"
    WHERE r.key='platform_owner' AND u.status='ACTIVE' AND u.id<>event."entityId"::uuid FOR UPDATE OF u,ur;
  IF NOT FOUND THEN RAISE EXCEPTION 'Cannot remove the final active owner'; END IF;
  DELETE FROM user_roles ur USING roles r WHERE ur."userId"=event."entityId"::uuid
    AND ur."roleId"=(event.metadata->>'roleId')::uuid AND r.id=ur."roleId" AND r.key='platform_owner'
    AND ur."assignedAt"=(event.metadata->>'assignedAt')::timestamptz;
  IF NOT FOUND THEN RAISE EXCEPTION 'Original assignment no longer present'; END IF;
  INSERT INTO audit_logs (id,action,"entityType","entityId",metadata)
    VALUES(gen_random_uuid(),'authorization.owner_revoked','UserAccess',event."entityId",
      jsonb_build_object('operator',session_user,'provisioningAuditId',event_id));
END $undo$;
COMMIT;
