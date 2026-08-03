# Course management

## Domain and lifecycle

Course categories organize courses by stable key and unique slug. Courses have normalized modes, schedules, books, prerequisites, outcomes, syllabus items, instructors, cover media, and gallery media. Instructors have ordered expertise and structured certificate records. Branches support multiple future records, while the seed creates only `main-branch`. All publishable entities use `DRAFT`, `PUBLISHED`, and `ARCHIVED`; public queries always require `PUBLISHED`.

Drafts may be incomplete. Publishing validates required descriptions and goals, category state, pricing intent, outcomes, active instructors, structured schedule/branch compatibility, and ready media/alt text. Saving edited public content returns it to draft for explicit review. Archiving removes it from public queries without destructive deletion. Course-child rows cascade with a course; category, instructor, branch, and referenced media deletion is restricted where losing a relationship would be unsafe.

## Admin and public routes

- Admin: `/admin/courses`, `/admin/course-categories`, `/admin/instructors`, `/admin/branches`, `/admin/media` plus course/instructor create and edit routes.
- Public: `/courses`, `/online-courses`, `/in-person-courses`, `/courses/[slug]`, `/instructors`, `/instructors/[slug]`, and `/branches`.

Admin lists provide bounded search, status/category/mode filters, sorting where applicable, and pagination. Editors manage plain-text safe content, integer-minor-unit pricing, multiple real modes, ordered newline collections, structured schedule rows, instructor assignment, media selection, SEO fields, and explicit publish/archive actions. Certificate facts must be accurate and authorized; the public page does not claim independent verification.

Public listings have truthful empty states, real database filters, pagination, responsive cards, and no draft leakage. Details omit empty sections and expose only published related instructors/schedules. Metadata uses record SEO overrides with safe fallbacks and canonical URLs. Course JSON-LD contains only stored facts. The sitemap includes only published course and instructor slugs.

## Media and caching

PostgreSQL stores metadata and references, never image bytes. The `MediaStorage` boundary supports an isolated local-development provider; production uses a fail-closed disabled provider until durable object storage is deliberately selected. Validation checks MIME and magic bytes, dimensions, byte limits, filename safety, and alt/decorative policy. Storage keys are generated, filesystem paths are never returned, remote imports do not exist, and deletion is refused while an asset is referenced.

Successful mutations revalidate affected catalog/admin paths. Public catalog and detail routes use a five-minute controlled revalidation window. A future durable provider may implement the same adapter and public hostname without changing the domain model.

## Seed, deployment, and limitations

The additive seed owns only stable category keys and initial creation defaults; later runs do not overwrite owner-edited fields. Seven source categories and one empty Persian-titled draft branch are created idempotently. Nothing is published and no user, instructor, qualification, price, schedule, address, contact, map, or media is invented.

Production migration is manual: back up, review `20260803075156_add_courses_instructors_branches_media`, inspect migration status, deploy, optionally run the seed twice, and verify counts/public emptiness. Never use local storage as durable production media. Current editors use lightweight line-oriented ordered collections rather than a rich text/page builder. Registration is an informational status only; enrollment, payment, attendance, placement tests, contact/blog/FAQ CMS, portals, classroom, production storage, and production SMS are Phase 9 or later work.
