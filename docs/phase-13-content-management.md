# Phase 13 — Public Content Management

## Scope and source decisions

Phase 13 implements Blog, FAQ, and Testimonials. The canonical source explicitly requires Blog, its seven category labels, FAQ, and the latest three homepage articles. It provides no article, FAQ, or testimonial records, so no content is seeded. Resources and Events remain deferred. Testimonials are included because the approved phase brief requires the capability; no dedicated public route was added because neither the canonical source nor current information architecture requires one.

## Architecture and models

- `BlogPost`: unique normalized slug, title, excerpt, bounded Markdown source, optional canonical category, `PublicationStatus`, stable `publishedAt`, optional SEO title/description, and timestamps.
- `FaqItem`: question, plain-text answer, `PublicationStatus`, bounded numeric `sortOrder`, and timestamps.
- `Testimonial`: quote, optional display name/context/date, `PublicationStatus`, bounded numeric `sortOrder`, and timestamps.

The existing `PublicationStatus` enum is reused. Blog categories are the seven canonical source categories and do not introduce a separate taxonomy system. There is no public staff-author relationship: internal editorial responsibility is represented by authorization and audit events, not by exposing staff accounts.

Migration: `20260815090000_add_public_content_management`. It creates the three tables, unique slug constraint, query-aligned indexes, length/order/category checks, and blog publication-timestamp invariant. It inserts no records.

## Publication and deletion rules

- Only `PUBLISHED` records are selected by public queries.
- Blog publication also requires a non-future `publishedAt`; the first publication timestamp remains stable across edits and is cleared on unpublish/archive.
- Draft and archived slugs return 404 and never enter sitemap results.
- No destructive deletion UI is provided. Staff can unpublish or archive records, which is reversible.
- Draft preview tokens are not implemented. The authorized admin edit screen is the review surface.

## Blog format and safety

Blog bodies store a deliberately small Markdown subset: H2/H3 headings, paragraphs, unordered lists, emphasis, strong emphasis, and labeled links. Rendering constructs React elements; it never parses stored HTML and never uses `dangerouslySetInnerHTML`. React escapes script tags, event attributes, iframe/object/embed/SVG fragments, and malformed markup as text. Links are limited to HTTP, HTTPS, mailto, tel, or safe root-relative paths; unsafe schemes lose link behavior.

Limits: title 3–180, slug 2–120, excerpt 20–420, body 40–50,000, SEO title 70, and SEO description 170 characters. Slugs use lowercase ASCII letters, digits, and single hyphens, and are unique. Metadata uses persisted SEO overrides when present and otherwise derives from the persisted title/excerpt only.

## Public routes and SEO

- `/blog`: published-only, newest publication first with stable ID ordering, nine records per page, and canonical category filters.
- `/blog/[slug]`: semantic article, breadcrumb, H1, publication date, safe body, canonical URL, Open Graph article metadata, and 404 for non-public records.
- `/faq`: published-only, deterministic `sortOrder` then ID ordering, native `<details>/<summary>` disclosure, and a truthful empty state.
- `/`: the latest three published articles replace the placeholder when records exist. Published testimonials render as semantic quotations only when records exist; the entire section is omitted when empty.
- `/sitemap.xml`: contains published blog slugs only. Drafts, admin routes, accounts, and previews are excluded.

FAQPage JSON-LD is intentionally omitted. Search eligibility is narrow and the product currently has no approved FAQ records; visible content and normal metadata are sufficient without SEO-only complexity.

## Admin routes and permissions

Admin routes live under `/admin/content` with Blog, FAQ, and Testimonials lists plus create/edit routes. Lists are bounded to 20 records, accept server-validated search/status filters, and use existing responsive admin cards, status chips, pagination, loading, and error boundaries.

Existing permissions are reused:

- `content.view`: view all content administration lists and records.
- `content.edit`: create, update, publish, unpublish, archive, and reorder all three domains.

The `content_editor` role already receives both permissions plus dashboard access. It does not receive role management, audit-log access, contact workflow, placement management, or super-administrator capabilities. Student users receive neither permission. No permission or role seed change is required.

## Audit logging

Transactional audit events cover create, update, publish, unpublish, and archive for every domain. FAQ/testimonial ordering changes are captured in update metadata. Blog audit metadata includes ID, slug, safe field names, and status transition. Full article bodies, FAQ answers, and testimonial quotes are never duplicated into audit metadata.

## Cache and invalidation

Published Blog lists/details, FAQ, testimonials, homepage content, and sitemap records use the existing serialized cache wrapper with its 300-second revalidation policy. Admin and draft queries bypass public cache. Mutations target `/`, `/blog`, affected blog slugs, `/faq`, `/sitemap.xml`, and relevant admin lists with `revalidatePath`, so staff do not depend only on time-based expiry.

## Privacy and testimonial consent

Testimonials may contain personal attribution. Staff must obtain and retain appropriate authorization or consent before publishing a name, role/context, date, quote, or future image. This phase does not claim that consent is technically recorded and does not introduce a fake consent model. Contact details are not stored or displayed in this domain. Anonymous attribution remains anonymous and is not described as verified.

## Media and environment

Content does not require images. No storage provider, media credential, editor environment variable, or external SDK is added. Production SMS and object storage remain unchanged and deferred. Environment changes: **None**.

## Testing

Unit coverage includes slug normalization, publication-date behavior, bounds, ordering validation, metadata derivation, supported formatting, raw HTML/script escaping, event-attribute/SVG/iframe/object/embed handling, and unsafe URLs. Disposable-database integration coverage exercises published/draft isolation, guessed draft slugs, deterministic ordering, and slug collision. Playwright coverage exercises public Blog/FAQ/testimonial behavior, draft 404, keyboard disclosure, Axe, overflow, content-editor access/editing, and student denial.

## Deferred items

Resources, Events, advanced taxonomy administration, comments, likes, ratings, public author profiles, draft-preview tokens, WYSIWYG editing, media-provider integration, testimonial consent workflow, destructive deletion, and dedicated testimonial routes are deferred.
