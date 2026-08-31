# Database Design — Phase 4

## Scope and platform

Phase 4 establishes PostgreSQL persistence without authentication or business workflows. PostgreSQL 17 is the production target; Prisma ORM and Client 7.9.1 use `@prisma/adapter-pg`. The local rehearsal used an isolated Homebrew PostgreSQL 18.4 cluster because Docker and PostgreSQL 17 binaries were unavailable. The schema uses PostgreSQL-17-compatible SQL and no provider extension.

`DATABASE_URL` is the pooled runtime connection. Prisma tooling prefers `DIRECT_URL` when present and otherwise uses `DATABASE_URL`. Both are server-only secrets. Prisma 7 reads its CLI datasource from `prisma.config.ts`; application validation remains in `src/config/env.ts`.

## Model inventory

| Model          | Purpose and sensitive data                                                                             | Key integrity and relations                     | Query indexes / deletion                                                                                           |
| -------------- | ------------------------------------------------------------------------------------------------------ | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| User           | Canonical E.164-style phone identity (personal data), status and last authentication time; no password | UUID PK; unique `phoneNumber`; optional profile | status/creation; user deletion cascades profile, roles and sessions, but nulls historical OTP/SMS/audit references |
| UserProfile    | Nullable Persian first/last names plus transitional legacy display name (personal data)                | UUID PK; unique FK to User                      | User cascade; existing users remain valid without names                                                            |
| Role           | Stable machine key and label                                                                           | UUID PK; unique key                             | deletion restricted while assigned                                                                                 |
| Permission     | Stable key such as `courses.view`                                                                      | UUID PK; unique key                             | deletion restricted while granted                                                                                  |
| UserRole       | User/role assignment                                                                                   | composite PK `(userId, roleId)`                 | reverse role index; user cascade, role restrict                                                                    |
| RolePermission | Role/permission grant                                                                                  | composite PK `(roleId, permissionId)`           | reverse permission index; role cascade, permission restrict                                                        |
| Session        | Cryptographic token hash and lifecycle times; raw tokens prohibited                                    | UUID PK; unique `tokenHash`; User FK            | user/expiry and expiry cleanup; user cascade                                                                       |
| OtpChallenge   | Phone, purpose, `codeHash`, limits and lifecycle; sensitive security data                              | UUID PK; optional User                          | phone/purpose/expiry, user/expiry and cleanup; User deletion sets null                                             |
| SmsDelivery    | Provider-neutral metadata and hashed recipient; body/payload prohibited                                | UUID PK; optional User and OTP                  | status/time, user/time, OTP; references set null                                                                   |
| AuditLog       | Action/entity/correlation IDs and bounded safe metadata                                                | UUID PK; optional actor                         | actor/time, entity/time, cleanup; actor deletion sets null                                                         |
| SiteSetting    | Typed, application-validated, non-secret value                                                         | UUID PK; unique key                             | no relations; no secrets or executable markup                                                                      |

Course, CourseCategory, Instructor, Branch, PlacementTest, ContactSubmission, MediaAsset, blog/CMS, enrollments, attempts, and other business entities are deferred until their domain rules are stable.

## Relationships

```mermaid
erDiagram
  User ||--o| UserProfile : has
  User ||--o{ UserRole : assigned
  Role ||--o{ UserRole : includes
  Role ||--o{ RolePermission : grants
  Permission ||--o{ RolePermission : included
  User ||--o{ Session : owns
  User o|--o{ OtpChallenge : may-own
  User o|--o{ SmsDelivery : may-own
  OtpChallenge o|--o{ SmsDelivery : tracks
  User o|--o{ AuditLog : acts
```

## Identifiers, naming, enums, and timestamps

UUIDs are the default primary key: Prisma supports them, PostgreSQL stores them compactly, and exposed IDs resist enumeration. Prisma generates IDs with `uuid()`; later trust boundaries must validate caller-provided identifiers. Prisma models are singular PascalCase, fields camelCase, PostgreSQL tables plural snake_case via `@@map`, and operational index names snake_case. Join tables use composite primary keys.

Stable states use `UserStatus`, `OtpPurpose`, `SmsDeliveryType`, `SmsDeliveryStatus`, and `SiteSettingValueType`. Audit actions remain strings because they evolve frequently. Enum changes require reviewed migrations; removal or rename requires a data rehearsal.

Timestamps use `TIMESTAMPTZ(3)`, represent UTC instants in application logic, and have semantic names. Persian-formatted dates belong in presentation. Server timezone is not persisted business state.

## Constraints and indexes

Unique constraints are not duplicated. Compound indexes put equality/filter columns before time: user status/creation; session user/expiry; OTP phone/purpose/expiry; SMS status/creation; audit actor/entity/time. Expiry indexes support cleanup, and reverse-FK indexes cover PostgreSQL's non-automatic side.

The migration contains PK, FK, unique, non-null, enum, length/native-type, and default constraints. Prisma cannot represent check constraints. Nonnegative attempts and timestamp ordering remain Phase 5 application-validation requirements; no manual check was added before those lifecycle rules exist.

## JSON and sensitive data

`AuditLog.metadata` is optional validated operational context, expected below 16 KiB, never indexed, and excludes personal payloads, OTPs, tokens, cookies, keys, connection strings, and provider dumps. `SiteSetting.value` is expected below 8 KiB and validated against `valueType`; it cannot store secrets, HTML, JavaScript, or an unbounded CMS document. JSON is not used for identity, RBAC, sessions, OTP lifecycle, or relations.

Phone numbers, names, OTP/session records, delivery tracking, and actor links are personal/security data requiring later retention rules. Raw tokens/OTPs, SMS bodies, credentials, and provider payloads are prohibited.

## Access, transactions, and errors

Only server modules import `src/server/database/prisma.ts`; presentation cannot import Prisma. Future routes call application services or narrow access functions such as `findUserByPhoneNumber`. A development global prevents hot-reload client multiplication. Production uses one module instance. Prisma engine/query logging is disabled; application code emits only redacted stable events.

`withDatabaseTransaction` applies a five-second timeout and two-second acquisition wait. Application services—not UI—own atomic boundaries. No automatic retry exists because replay safety is workflow-specific. Default database isolation remains until a workflow justifies stricter isolation.

Prisma errors normalize uniqueness, FK, not-found, connection, and pool timeout failures. Public errors never include Prisma codes, SQL, names, hosts, credentials, or stacks. Connection-string and metadata redaction provide defense in depth.

## Readiness

Liveness never touches PostgreSQL. Readiness executes read-only `SELECT 1` with a two-second bound. Success is HTTP 200 `ready`; failure/timeout is HTTP 503 `unavailable`. Only status, timestamp, optional version, and the request-ID header are exposed. Failure logs contain a stable event and request ID, never the raw error.

## Migration record

- Name/path: `20260802105254_init_database_foundation` at `prisma/migrations/20260802105254_init_database_foundation/migration.sql`.
- Creates 11 application tables, five enums, documented indexes/uniques, and 11 foreign keys.
- Check constraints: none; see constraint strategy above.
- Data loss/backfill: none on an empty database; only new objects are created.
- Order: run filesystem order; never rename, rewrite, squash, or reorder an accepted migration.
- Rollback: Prisma has no down migration. Verify a backup first. Restore or forward-fix populated systems instead of dropping tables.

Owner-operated production commands (never automated):

```bash
DATABASE_URL="<runflare-application-or-direct-url>" \
DIRECT_URL="<runflare-direct-url-if-required>" \
npx prisma migrate status

DATABASE_URL="<runflare-application-or-direct-url>" \
DIRECT_URL="<runflare-direct-url-if-required>" \
npx prisma migrate deploy
```

Verify a backup before migration and readiness afterward. `migrate deploy`, `db push`, and resets never run during install, build, start, or Git push.

## Seed policy

`npm run db:seed` upserts `student`, `staff`, and `administrator`, 22 stable permissions, and additive mappings. It does not overwrite owner-managed values or delete grants. It creates no administrator user, password, OTP, phone, demo user, setting, or business data. Destructive permission changes require an explicit migration/data plan.

## Local and test setup

Use PostgreSQL 17 where available. Create separate local databases and copy placeholders from `.env.example`; never reuse production credentials. Docker Compose is absent because Docker is unavailable and local PostgreSQL tooling exists.

```bash
createdb lingowhiz_development
createdb lingowhiz_test
DATABASE_URL="postgresql://<local-role>@127.0.0.1:5432/lingowhiz_development" npm run db:migrate:dev -- --name <change>
DATABASE_URL="postgresql://<local-role>@127.0.0.1:5432/lingowhiz_development" npm run db:seed
```

Integration tests require a loopback URL whose database name contains a distinct `test` segment. The guard rejects remote hosts and ambiguous names. Tests do not reset arbitrary databases, depend on developer data, or contact production.

## Runflare and operations

Provision application and PostgreSQL 17 as separate, preferably same-region services. Store URLs as secrets; preserve provider-required SSL parameters. Prefer a pooled least-privilege runtime role, separate direct migration role, IP allowlisting, backups with restore rehearsal, and connection limits compatible with replicas. Endpoint, SSL, pooling, allowlisting, backup, encryption-at-rest, and role capabilities require owner-panel verification; encryption at rest is not claimed. Production was not accessed in Phase 4.

## Limitations and evolution

Phase 5 uses the existing schema unchanged. Challenge replacement and consumption use short serializable transactions plus phone-keyed PostgreSQL advisory locks. SMS runs after challenge commit; delivery failure invalidates the challenge. Successful verification atomically consumes the challenge, upserts the canonical-phone user, assigns the seeded `student` role idempotently, rotates sessions, and writes audits. Correctness never depends on cleanup jobs.

Phase 6 also requires no schema change. Existing unique role/permission keys, composite user-role and role-permission keys, reverse indexes, and audit actor relation satisfy RBAC and bootstrap integrity. Permission resolution queries one user's assignments and nested grants. Dashboard queries are bounded; audit pagination uses the existing `createdAt` index. The reference seed adds four roles and explicit mappings but creates no user or assignment.

Local rehearsal used PostgreSQL 18.4, not target 17; SQL uses compatible primitives but requires final rehearsal on the chosen PostgreSQL 17 service. Retention automation, lifecycle check validation, authorization, OTP/session services, telemetry, backup verification, and business schemas remain deferred. Every future schema change receives a new immutable migration.

## Source-alignment maintenance

The canonical product source and brand rename require no persisted schema change. Technical database names remain unchanged to avoid cosmetic infrastructure risk. No Prisma schema, migration SQL, migration directory, table, enum, relation, or seed reference data changed during this task.

# Phase 8 managed catalog design

## Domain entities and relationships

`CourseCategory` owns stable source-category keys, owner-editable Persian titles/slugs, ordering, copy, and lifecycle state. `Course` belongs to one category and owns public copy, pricing, registration policy, SEO, lifecycle timestamps, and ordered detail children. Course modes are normalized through `CourseModeAssignment`, allowing online, in-person, private, or hybrid combinations without conflicting booleans.

`CourseSchedule` stores ISO dates, local wall-clock minutes, IANA timezone, weekday, optional capacity, and an optional branch. Online schedules may omit a branch; application validation requires a published branch for public in-person schedules. Enrollment and attendance are deliberately absent. `CourseBook`, `CoursePrerequisite`, `CourseOutcome`, and `CourseSyllabusItem` are ordered plain-text children so owners can edit and reorder them without executable HTML or an unvalidated content blob.

`Instructor` owns public identity, biographies, experience summary, profile media, SEO, and lifecycle state. `InstructorExpertise` and `InstructorCertificate` are ordered structured records; issuer, date, URL, and public visibility remain optional. `CourseInstructor` is the composite-unique many-to-many assignment with role, ordering, and lead flag. Application validation prevents assigning archived instructors and prevents multiple lead assignments.

`Branch` uses a stable key and slug and supports multiple future records while the seed creates only `main-branch` as an incomplete draft. Address, phone, email, coordinates, map URL, hours, descriptions, cover, and SEO remain nullable until owner supplied. `CourseSchedule` references branches with `Restrict` deletion.

`MediaAsset` stores provider-independent metadata only—not binary/base64 data. `Course.coverMedia`, `Instructor.profileMedia`, and `Branch.coverMedia` use restricted nullable references. `CourseGalleryItem` owns ordered gallery associations. `MediaAsset.createdByUser` is nullable with `SetNull` for historical attribution.

## Lifecycle, publication, and deletion

Categories, courses, instructors, branches, schedules, and media use explicit enums. Public queries require `PUBLISHED`; drafts and archived rows are excluded. Publishing is an application transition with required-field validation and server-owned timestamps. Unpublish returns content to draft; archive preserves URLs and history but makes them public 404s. Published/assigned content is archived rather than hard-deleted. Foreign keys restrict deletion of referenced categories, branches, instructors, and media. Removing a media association never implicitly deletes storage.

Slugs use lowercase ASCII letters/numbers with single hyphens, are globally unique per entity, and remain owner-controlled. Canonical paths are generated from slugs rather than stored arbitrary URLs. Drafts may be incomplete; published records cannot.

## Pricing, capacity, and registration

Money uses nullable `BigInt` minor units plus an ISO-style three-character currency (initial UI default `IRR`); floating point is prohibited. Discount must be positive and lower than the base price. `CONTACT` pricing explicitly represents owner consultation; a missing draft price is never displayed as zero. Course capacity and schedule capacity are nullable positive integers. No enrollment count is stored because Phase 8 has no real enrollment system.

Registration is a display policy (`CLOSED`, `CONTACT`, `OPEN`) and instruction text only. It does not create enrollment, payment, reservation, or availability claims.

## Scheduling and time

Dates use PostgreSQL `date`; wall-clock start/end use integer minutes from midnight; timezone is an IANA identifier. This avoids formatted Persian dates and ambiguous server timezone conversion. End date cannot precede start date and end minutes must exceed start minutes; application validation and database check constraints enforce these invariants.

## Media ownership and storage

Media keys are unique, opaque, relative provider identifiers. Allowed images are JPEG, PNG, and WebP with recorded byte size and dimensions. Meaningful media requires alt text before its owning entity can publish; `isDecorative` permits an intentional empty alt. SVG and remote URL ingestion are prohibited. Development storage is isolated under a Git-ignored directory; production uses the configured Runflare persistent filesystem disk and fails media operations closed when that mount is unavailable.

## Index and query strategy

Unique constraints already index category/course/instructor/branch slugs and media storage keys. Compound indexes support public status/publication ordering, course category/status, featured/status, instructor/status, branch/status, schedules by course/date, gallery/media references, and join traversal. Admin search is bounded and uses case-insensitive title/name/slug predicates with pagination; no unbounded browser load occurs. Index order begins with equality filters (`status`, category/mode FK) before sort columns (`publishedAt`, `sortOrder`, dates).

Public list/detail queries select only published relations and bounded children. Admin queries remain dynamic/private and paginate. No draft is shared-cached. Mutations revalidate affected public paths; public reads use controlled Next.js revalidation without caching private editor data.

## Sensitive data and audit

Course/category/branch public copy is non-sensitive only after publication. Draft contacts and media storage keys are operational data and never enter shared caches or audit metadata. Instructor records intentionally exclude phone, address, national identifier, and private contact details. Audit records contain actor, action, entity identifiers, request ID, and bounded field-name/status summaries—never bodies, binaries, absolute storage paths, or secrets.

## Migration and future boundaries

The Phase 8 migration is additive: new enums/tables, foreign keys, indexes, and check constraints only. It does not alter authentication/RBAC data or backfill fictional business records. Production deployment remains an explicit owner-run `prisma migrate deploy`; build/start never migrate. Rollback before writes may drop the new objects; after owner content exists, rollback requires backup/export and forward correction rather than destructive table removal.

Enrollment, payment, attendance, classroom, placement tests, contact workflow, generic CMS/page builder, and teacher portal remain outside this schema. A future registration domain may reference immutable course/schedule identifiers without changing Phase 8 pricing copy. Future managed homepage/content may reference published catalog records but does not reuse course tables as a generic CMS.

# Phase 9 placement-test authoring and review foundation

## Integrity strategy

`PlacementTest` is the mutable owner-controlled definition. Draft questions, their four ordered options, level rules, and recommendation mappings remain editable. Publishing runs one serializable transaction that validates the complete draft, derives its integer maximum score, assigns the next per-test version number, copies all delivery/scoring fields into version-owned rows, and only then changes `publishedVersionId`. Existing `PlacementTestVersion` rows and their children are never updated by application services.

An attempt references one exact published version, never mutable draft rows. Answer and result records retain the question, selected/correct option, skill, level, and recommendation display snapshots required to interpret history even if a mutable course title or skill label later changes. Phase 10 owns attempt creation, answer persistence and trusted scoring; Phase 9 creates only the schema and private administrator review queries.

## Entities and relations

- `PlacementSkillCategory`: stable unique key, owner-editable Persian label, order and active state; restricted while draft/version questions or skill results reference it.
- `PlacementTest`: unique key/slug, copy, instructions, availability, attempt/time/navigation/randomization policy, SEO, lifecycle and nullable active-version pointer.
- `PlacementQuestion` and `PlacementQuestionOption`: mutable draft bank owned by one test. A publishable multiple-choice question has four uniquely ordered options and one correct option.
- `PlacementLevelRule` and `PlacementLevelRecommendation`: mutable contiguous integer score thresholds and ordered published-course references.
- `PlacementTestVersion`, `PlacementVersionQuestion`, `PlacementVersionQuestionOption`, `PlacementVersionLevelRule`, and `PlacementVersionRecommendation`: immutable publication snapshot with version number unique per test.
- `PlacementAttempt` and `PlacementAttemptAnswer`: authenticated-user attempt foundation tied to one test/version with server-owned score/result fields and long-term answer snapshots.
- `PlacementResult` and `PlacementSkillResult`: one immutable finalized result per attempt and ordered per-skill breakdown.
- `PlacementAttemptReviewNote`: append-only internal plain-text note authored by an authorized user.

Automatic scores use positive integer units; floating-point accumulation is prohibited. Question difficulty is an analytics/editor taxonomy and never changes a score implicitly. Final level rules must cover every integer from zero through the derived maximum score exactly once, without gaps or overlaps. Recommendations are advice only and never enroll a user.

## Secrecy, privacy and review

Correctness fields live only in server-owned draft/version tables. Learner preview and future delivery use explicit DTOs that omit option IDs indicating correctness, `isCorrect`, explanations, thresholds, and internal snapshots. Answer-review queries require placement-attempt review authority and remain private/no-store. Answers, scores, inferred levels, skill weaknesses, timestamps, writing text and review notes are personal educational data. Lists show masked phones, use opaque IDs, paginate server-side, and never include OTP, session, SMS, audit payload or unrelated profile fields.

Review status is separate from raw automatic scoring. Phase 9 permits status transitions and append-only notes but does not alter automatic correctness, upload speaking artifacts or implement manual component scoring. A future manual score must be additive and separately audited. Export generation is deferred behind `placement_results.export`; any future service must be bounded, server-generated, CSV-injection-safe and ephemeral.

## Constraints, indexes, deletion and caching

Unique constraints cover test key/slug, version number per test, order within every question/rule/option collection, one answer per attempt/question, and one result per attempt. Checks enforce positive score/time/count fields and valid score ranges. Compound indexes follow equality filters before dates/order: test status, question test/order, version test/number, attempts by user/test/version/status/review plus start date, answers by attempt/question, results by level/completion, and notes by attempt/date.

Draft-only tests without versions/attempts may be deleted by an explicit future confirmation workflow. Published tests and tests with attempts are archived. Draft child rows cascade only with their mutable definition. Version rows and attempts use restrictive relationships so normal archival cannot erase history. Review notes are append-only; correction uses a later note. Admin authoring, previews, versions and reviews are dynamic private/no-store. Only the public placement introduction may use controlled revalidation, and correct-answer data never enters a shared cache.

## Migration and future boundary

The focused Phase 9 migration is additive and backfills nothing. Production deployment is manual after backup and SQL review; build/start never migrate. Before any test data exists, rollback may remove the new objects. After publication or attempts, preserve/export educational history and forward-fix instead of dropping tables. Phase 10 implements attempt creation, resume/timers, answer APIs, submission, trusted scoring, and focused user results/history. Speaking/writing flags create a manual-review boundary; booking and recording delivery remain deferred. Enrollment, payment, portals, classroom, production SMS and production object storage remain outside this schema.

## Phase 10 execution integrity

Migration `20260803133000_complete_placement_attempt_execution` persists question/option delivery order and resume position, proves answer question membership in the exact attempt version with compound foreign keys, enforces one active attempt per user/test, adds expiration indexes, and checks score/timestamp ranges. It has no backfill and requires the documented precondition of zero production answer rows before deployment.

# Phase 11 contact and support management

## Entities, ownership, and privacy

`ContactSubmission` is a deliberately bounded support record rather than a generic CRM lead. It stores one normalized full name, canonical Iranian mobile, optional normalized email, bounded plain-text subject/message, preferred response method, optional authenticated user and published-course relations, a course-title snapshot, validated internal source path, explicitly allowlisted UTM fields, workflow status/priority/assignment, an HMAC deduplication digest, and server-owned lifecycle timestamps. Public clients never control user, status, priority, assignment, spam, archive, response, or audit fields.

`ContactInternalNote` is append-only internal plain text. `ContactStatusHistory` and `ContactAssignmentHistory` are immutable operational history. Actor and assignee relations use `SetNull`, while safe labels are snapshotted so staff deletion does not make historical transitions unintelligible. Submission deletion is not exposed by application code; archive is the normal retention action. Child notes/history remain owned by the submission and are removed only if an exceptional, separately approved hard-delete/retention operation removes the submission itself.

Names, phones, emails, message bodies, attribution, user links, notes, and histories are personal or sensitive operational data. Public responses expose no submission identifier or stored fields. List queries select no message body and mask phones. Detail access under `contacts.view` may display the full phone/email because direct response is the operational purpose; they are never delivered to unauthorized client code. Audit metadata excludes full names, phone/email, message/note content, UTM values, and source query data.

## Lifecycle and assignment

Statuses are `NEW`, `OPEN`, `IN_PROGRESS`, `WAITING_FOR_USER`, `RESOLVED`, `SPAM`, and `ARCHIVED`. The application owns one explicit transition map. Entering `RESOLVED` sets `resolvedAt`; leaving it clears that timestamp. Entering `SPAM` or `ARCHIVED` sets its corresponding timestamp; restoring clears only the timestamp for the state being left. Every real change appends history and a bounded audit record in the same transaction.

Priorities are `LOW`, `NORMAL`, `HIGH`, and `URGENT`; public submission always starts at `NORMAL`. Priority changes are audited but imply no SLA or emergency service. Assignment is optional and may target only an active user whose current permissions include `contacts.update`. Assign/unassign appends immutable history and audit. Existing permissions remain sufficient: `contacts.view`, `contacts.update`, and `contacts.export`; no general CRM or extra permission taxonomy is introduced.

## Relations, source, attribution, and consent

Guest submissions have no `userId`. Authenticated submissions resolve the user exclusively from the server session and never merge by phone. User deletion uses `SetNull`. A related course is accepted only when currently `PUBLISHED`, uses `SetNull` on later deletion, and retains `courseTitleSnapshot` so archive/deletion does not erase meaning.

`sourcePage` is an internal absolute path only, with fragments/query removed before storage; arbitrary URLs and sensitive query values are rejected. UTM storage is limited to five individually bounded strings and has no analytics/provider side effect. Phase 11 does not collect marketing or newsletter consent and does not invent legal copy. Submission is treated as a request to process the supplied data solely to respond; future marketing consent must be a separate field and workflow after owner/legal approval.

Preferred methods are `PHONE`, `SMS`, `EMAIL`, and `NO_PREFERENCE`. They express preference, never guarantee a channel or response time. Telegram and Bale are omitted until owner-approved operational channels exist. No provider sends an automatic email or SMS.

## Abuse and deduplication

Canonical phone normalization reuses Phase 5 authentication code. HMAC-derived phone/network/user keys feed the existing rate-limiter abstraction; no plaintext phone enters an in-memory key or audit. A global limiter adds process-wide protection. The current memory implementation remains insufficient for horizontally scaled Runflare deployment.

A stable HMAC over canonical phone plus normalized subject/message is indexed as `deduplicationHash`. Submission takes a phone-keyed PostgreSQL advisory lock, checks the digest only within a short server-owned window, and returns the same generic success shape for a duplicate without creating a second row. The digest contains no plaintext message. A filled honeypot receives generic success without persistence and writes only a bounded abuse audit event. Payload, field, internal-link, course-publication, and safe-link constraints are applied before persistence. CAPTCHA remains a documented future adapter boundary, not a Phase 11 dependency.

## Queries, indexes, export, and retention

Admin list/search is server-paginated and bounded. Equality filters precede sort fields in compound indexes: `(status, submittedAt)`, `(priority, submittedAt)`, `(assignedToUserId, status, submittedAt)`, `(userId, submittedAt)`, and `(courseId, submittedAt)`. Individual indexes on normalized phone, normalized email, digest, and submitted time support exact/limited search and duplicate checks. Child indexes use `(contactSubmissionId, createdAt)`. Subject/name text contains-search remains bounded and paginated; PostgreSQL trigram/full-text search is intentionally deferred until volume evidence justifies an extension and operational plan.

CSV export is generated on demand behind `contacts.export`, respects validated filters, caps rows, creates no persistent file, excludes message bodies, notes, UTM, authentication data, and raw audit data, masks phones, and neutralizes formula-leading cells before RFC-style CSV quoting. Export requests are audited without exported content.

There is no normal hard-delete UI. Archive preserves the complete record. A final retention duration and account-deletion/anonymization policy require owner/legal approval; until then, operators must treat contact records as retained personal data, restrict access, include them in backup/restore planning, and avoid ad-hoc deletion. Phase 12 may expose an owner-only contact history using a separate allowlisted DTO; internal notes and administrative decisions remain private.

## Migration and rollback

The focused Phase 11 migration is additive: four enums, four tables, explicit foreign keys, indexes, and lifecycle checks. It changes no authentication, catalog, placement, media, or historical migration. It has no backfill and seeds no contact data. Before real writes, rollback can remove the new objects; after submissions exist, back up/export as approved and forward-fix rather than dropping personal records. Production migration remains an explicit owner-run operation and was not performed during development.

# Phase 13 public content management

Migration `20260815090000_add_public_content_management` adds `BlogPost`, `FaqItem`, and `Testimonial` while reusing `PublicationStatus`. Blog slug uniqueness and a database format check protect the public route; category values are limited to the seven canonical source keys. A publication check requires `publishedAt` exactly for published blog records. Length checks bound stored editorial text, while FAQ/testimonial order checks constrain values to 0–10,000.

Indexes match public queries: Blog status/publication date/ID and category/status/publication date; FAQ and Testimonial status/order/ID. Stable ID tie-breakers prevent nondeterministic equal-date/order results. The migration adds no relation to staff users because audit logs already retain internal actors and the product has no approved public author model. No content is seeded. Production migration remains a manual owner operation after review and backup; build/start never migrate.
