# Authorization and Admin Operations — Phase 6

## Architecture

Authorization is a project-owned, permission-level RBAC layer under `src/features/authorization`. The domain registry defines stable machine keys once. Infrastructure resolves current user-role-permission joins from PostgreSQL. Application helpers evaluate individual, any, or all permissions; page guards redirect unauthenticated users to a validated login return path and authenticated-but-forbidden users to `/admin/unauthorized`. The admin API returns 401 or 403 JSON with a request ID. UI visibility is never an authorization control.

`getAuthorizationContext` uses React request memoization only. Nothing is cached process-wide or stored in cookies/localStorage. Role changes take effect on the next server request without rotating the session. Future object authorization belongs to each domain application service: first require the operation permission, then scope the resource query/ownership decision without leaking existence.

Admin routes are dynamic, private/no-store, noindex/nofollow, and isolated from the static public layout. `/admin` requires `dashboard.view`; `/admin/audit-logs` also requires `audit_logs.view`; `/admin/roles` also requires `roles.manage`. `GET /api/admin/overview` enforces `dashboard.view` and never redirects to HTML.

## Permission and role matrix

All grants are explicit; wildcards are forbidden.

| Role                     | Permissions                                                                                                                |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `student`                | None                                                                                                                       |
| `staff`                  | `dashboard.view`, `users.view`, `courses.view`, `placement_tests.view`, `contacts.view`, `contacts.update`, `content.view` |
| `content_editor`         | Dashboard/content view and edit; course view/create/edit; instructor view/create/edit; branch view/edit; media view/upload |
| `support_agent`          | `dashboard.view`, `contacts.view`, `contacts.update`                                                                       |
| `placement_test_manager` | Dashboard; placement test view/create/edit/publish; attempt view/review/note; result export; request view/approve          |
| `administrator`          | All 34 stable permissions, preserving the broad historical administrator contract                                          |
| `super_administrator`    | All 34 stable permissions, assigned only through owner bootstrap                                                           |

Specialists cannot publish courses, instructors, or branches, edit settings, inspect audits, or manage roles. Content publication is governed by the existing `content.edit` permission and is therefore available to content editors. `administrator` remains broad for compatibility; narrowing it requires a separately reviewed data migration because prior seeds may already have granted every permission. Seeds are additive and never create or assign a user.

## Admin shell and data

The mostly server-rendered RTL shell has a desktop sidebar, bounded mobile dialog, focus trap/restoration, Escape handling, skip link, top bar, logout, active navigation, loading/error states, and permission-filtered links. No unavailable business route appears. The dashboard reads real counts for users, valid active sessions, roles, permissions, successful authentications, failed OTP checks in the last 24 hours, and eight recent safe audit records. Audit history is read-only, paginated at 20 rows, and excludes metadata, phone numbers, hashes, tokens, OTPs, provider details, and raw payloads. Role summary is read-only.

## Super-administrator bootstrap

The owner must first complete normal OTP login so the user exists, then seed reviewed reference roles and run the CLI manually. It never creates an identity, password, OTP, session, or bypass.

Local disposable example:

```bash
DATABASE_URL="postgresql://<local-role>@127.0.0.1:5432/lingowhiiz_test" \
NODE_ENV=test npm run admin:bootstrap -- --phone="+989xxxxxxxxx" --confirm
```

Production requires all of `--confirm`, `--environment=production`, and an exact `--confirm-host=<database-host>` match. Never paste credentials into shell history; use the platform secret environment and first verify migration/seed state. The command masks the target phone, is idempotent, and records either `authorization.super_admin_bootstrapped` or `authorization.super_admin_assignment_present`. It is never called by install, build, start, deploy, migration, or seed.

## Managing administrator access

Administrators with `roles.manage` can use `/admin/access` to search existing
users by canonical/local Iranian mobile number or profile name. Enabling admin
access creates a dedicated role through the existing `Role`, `UserRole`, and
`RolePermission` relationships; it does not change or duplicate the learner
identity. Disabling access removes administrative role assignments while the
user, learner data, sessions, and audit history remain intact.

The editor groups the central permission registry under Persian operational
headings. Permission dependencies are applied atomically: for example,
`placement_requests.approve` includes `placement_requests.view`, while
`placement_attempts.review` includes `placement_attempts.view`. Read access to
placement results and requests never implies approval authority. Every update
is a transaction and records the target UUID, previous/new access state, and
added/removed permission keys without phone or session data.

Shared `super_administrator` assignments are protected. Ordinary access
management cannot edit the acting administrator's own access, and the last
active effective `roles.manage` holder cannot be demoted. Because permissions
are loaded from PostgreSQL for every new server request, changes take effect on
the target user's next navigation or refresh without sign-out.

## Security and deferrals

Authorization uses live database state; client route manipulation cannot add grants. The seed and composite keys prevent duplicate assignments. Bootstrap audits contain actor/target UUID, source, and environment only. Admin denial audits contain no permission topology or personal data. Generic role CRUD remains deferred; access management is intentionally limited to assigning a per-user permission set for existing accounts.

## Phase 8 permissions

The registry adds `instructors.view/create/edit/publish`, `branches.view/edit/publish`, and `media.view/upload/delete`. Course management continues to use `courses.view/create/edit/publish`. Content editors may create and edit drafts, instructors, the current branch, and upload media, but cannot publish or delete media. Administrators and super administrators receive the synchronized registry; the additive seed creates no user or assignment. Every admin page and mutation checks its permission server-side.

## Phase 9 permissions

Placement managers receive test authoring/publication plus `placement_attempts.view`, `placement_attempts.review`, `placement_attempts.note`, protected result export, and separate `placement_requests.view` / `placement_requests.approve` capabilities. Content editors and support agents receive no private attempt access; generic staff no longer receives attempt viewing.

Phase 10 learner access uses object ownership rather than RBAC: attempt, result, and history queries derive the user from the session and hide other users’ opaque IDs. Administrative access retains the separate Phase 9 permissions.

## Phase 13 content permissions

Phase 13 reuses `content.view` and `content.edit`; no new permission keys or seed grants are introduced. `content.view` protects the Content landing page and all Blog/FAQ/Testimonial lists. `content.edit` protects every create/edit route and server mutation, including publish, unpublish, archive, and numeric reorder operations. The existing `content_editor` role has both permissions and `dashboard.view`, so it can manage these domains without receiving role management, audit-log access, contact workflow, placement management, settings, or super-administrator capabilities. Students have neither content permission. Administrators and super administrators retain their established full-registry behavior.

## Phase 11 contact permissions

Phase 11 reuses the existing `contacts.view`, `contacts.update`, and `contacts.export` permissions. Support agents can list/detail, change workflow/priority/assignment, and add append-only notes, but cannot export. Content editors and placement-test managers receive no contact access. Staff retains view/update compatibility; administrators and super administrators inherit all three. Assignment targets must be active users who currently resolve `contacts.update`. Navigation and dashboard contact metrics are filtered by `contacts.view`; list/detail routes and every mutation/export repeat server authorization even when links are hidden.
