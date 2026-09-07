# Course management

## Domain and lifecycle

Course languages are the primary public discovery dimension. Each newly authored course must select exactly one language, while the nullable database relation provides a safe transition for existing rows. Course categories remain an independent audience/use-case dimension organized by stable key and unique slug. Courses also have normalized modes, schedules, books, prerequisites, outcomes, syllabus items, instructors, cover media, and gallery media. Instructors have ordered expertise and structured certificate records. Branches support multiple future records, while the seed creates only `main-branch`. All publishable entities use `DRAFT`, `PUBLISHED`, and `ARCHIVED`; public queries always require `PUBLISHED`.

Drafts may be incomplete. Publishing validates required descriptions and goals, category state, pricing intent, outcomes, active instructors, structured schedule/branch compatibility, and ready media/alt text. An ordinary edit of a published course remains published and therefore runs the same publication-safety checks; moving it back to draft requires the explicit «لغو انتشار» action. Archiving removes it from public queries without destructive deletion. Course-child rows cascade with a course; category, instructor, branch, and referenced media deletion is restricted where losing a relationship would be unsafe.

## Admin and public routes

- Admin: `/admin/courses`, `/admin/course-languages`, `/admin/course-categories`, `/admin/instructors`, `/admin/branches`, `/admin/media` plus course/instructor create and edit routes.
- Public: `/courses` is the active-language landing page; `/courses/language/[slug]` lists only that language's published courses and applicable categories. Direct course details remain at `/courses/[slug]`. The other catalog routes are `/online-courses`, `/in-person-courses`, `/instructors`, and `/instructors/[slug]`. Public Branch UI/routes are centrally gated by `PUBLIC_BRANCHES_ENABLED` and default to hidden; Admin and Course relations remain available.

Admin lists provide bounded search, status/category/mode filters, sorting where applicable, and pagination. The course editor separates the minimum draft data, public content, scheduling, and optional media/SEO. It accepts Persian, Arabic, or English digits for numeric fields, preserves entered values after failures, reports field-specific errors, and focuses the first invalid field. A record-scoped, versioned `sessionStorage` recovery draft is updated after 750 ms of inactivity, never stores files or credentials, offers restore/discard after reload, warns on server-version conflict, and clears only after confirmed success or discard. Schedules use labeled date/time/day/branch controls and preserve optional end dates. Editors manage plain-text safe content, integer-minor-unit pricing, multiple real modes, ordered newline collections, instructor assignment, existing-media selection, SEO fields, and explicit publish/archive actions. Certificate facts must be accurate and authorized; the public page does not claim independent verification.

Public listings have truthful empty states, real database filters, pagination, responsive cards, and no draft leakage. Active language routes are included in the sitemap. An inactive language is absent from the public landing page and its route returns not found; it may remain selected on an existing course so an administrator can safely migrate that record. Details omit empty sections and expose only published related instructors/schedules. Metadata uses record SEO overrides with safe fallbacks and canonical URLs. Course JSON-LD contains only stored facts. The sitemap includes only published course, active language, and instructor slugs.

## Media and caching

PostgreSQL stores metadata and references, never image bytes. The `MediaStorage` boundary uses a configurable filesystem root: local development may use `.media-development`, while production uses the Runflare persistent disk mounted at `/data/lingowhiiz-media`. Course saves only associate already-existing media IDs and never invoke storage, so unavailable storage does not block a draft or ordinary metadata edit and existing selections are retained. A new upload remains a separate media operation and shows disabled availability before fields can be entered. Validation checks MIME and magic bytes, dimensions, a centrally configured 20 MB default/50 MB hard maximum, filename safety, and alt/decorative policy; Next transport derives its limit from the same value with multipart overhead. The full upload is buffered for validation, while media delivery streams from disk. Storage keys are generated and nested by year/month, filesystem paths are never returned, remote imports do not exist, and deletion is refused while an asset is referenced.

Successful mutations revalidate affected catalog/admin paths. Public catalog and detail routes use a five-minute controlled revalidation window. A future durable provider may implement the same adapter and public hostname without changing the domain model.

## Seed, deployment, and limitations

### Course-language migration checklist

The migration `20260907120000_add_course_languages` is additive and must be reviewed and deployed manually. Back up the database, run the normal migration-status check, deploy the migration, and confirm that `Course.languageId` remains nullable while backfill is in progress. Do not make it non-null until every existing course has been assigned and the application has been observed in production.

Create these records in `/admin/course-languages`, initially inactive if content assignment is not ready, using only the bundled image choices:

- انگلیسی — `english` — `/images/langs/english.svg.webp`
- آلمانی — `german` — `/images/langs/deutch.svg.webp`
- چینی — `chinese` — `/images/langs/chinese.svg.webp`
- ایتالیایی — `italian` — `/images/langs/italy.svg.webp`
- اسپانیایی — `spanish` — `/images/langs/spanish.svg.webp`
- ژاپنی — `japanese` — `/images/langs/japanese.svg.webp`
- روسی — `russian` — `/images/langs/russian.svg.webp`
- فرانسوی — `french` — `/images/langs/french.svg.webp`

Find all unassigned existing records with `SELECT id, title, slug FROM courses WHERE "languageId" IS NULL ORDER BY title;`, assign each through the course editor, and verify the result with `SELECT count(*) FROM courses WHERE "languageId" IS NULL;`. Activate a language only when its public route is intended to be discoverable. The homepage language strip intentionally continues to link to `/courses` until those records and routes are guaranteed in deployed data.

The additive seed owns only stable category keys and initial creation defaults; later runs do not overwrite owner-edited fields. Seven source categories and one empty Persian-titled draft branch are created idempotently. Nothing is published and no user, instructor, qualification, price, schedule, address, contact, map, or media is invented.

Production migration is manual: back up, review `20260803075156_add_courses_instructors_branches_media`, inspect migration status, deploy, optionally run the seed twice, and verify counts/public emptiness. Never use local storage as durable production media. Current editors use lightweight line-oriented ordered collections rather than a rich text/page builder. Registration is an informational status only; enrollment, payment, attendance, placement tests, contact/blog/FAQ CMS, portals, classroom, production storage, and production SMS are Phase 9 or later work.
