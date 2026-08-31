# Contact and support management — Phase 11 design

## Scope and truthful public content

Phase 11 replaces `/contact`'s placeholder with a real guest/authenticated submission workflow and a small operational admin surface. It is not an enterprise CRM, messaging platform, newsletter, or student support chat. The canonical source calls for phone, address/map, Bale, Telegram, Instagram, office hours, public email, and a form. Only the form can be implemented truthfully because the owner has supplied none of the channel values. The page therefore explains that confirmed direct channels will be published later and links to courses and placement testing without fake labels, map embeds, icons, URLs, or structured data.

Future managed contact settings have a typed product boundary—phone, email, address, map URL/coordinates, Bale, Telegram, Instagram, and office hours—but Phase 11 creates neither settings UI nor seeded placeholder values. Phase 13 may implement that boundary after verified owner data is available.

## Submission contract

The public form accepts:

- required full name: trimmed, repeated whitespace collapsed, Persian/Latin preserved, 2–160 characters;
- required Iranian mobile: normalized by the existing Phase 5 function to canonical `+98...` form;
- optional lower-cased email, at most 254 characters;
- required plain-text subject, 3–160 characters;
- required plain-text message, 10–5,000 characters with safe line breaks;
- preferred method: phone, SMS, email, or no preference; email preference requires an email value;
- optional currently published course ID;
- internal same-origin source path;
- five optional bounded UTM values;
- an accessibly hidden honeypot.

No HTML or Markdown is executed. React escapes message/note rendering. Links in submitted text are inert plain text. The JSON API enforces a small request body before parsing. Public mass-assignment keys such as `userId`, `status`, `priority`, and `assignedToUserId` are rejected by strict Zod objects.

Authenticated user linking comes only from the current valid session. The form may prefill the current canonical phone and optional profile display name, but the submitted contact values remain the request's response details; the public client cannot select a user. Guest submission creates no account and phone matching never merges records or reveals account existence.

The success response is generic (`{ ok: true, requestId }`) and exposes no record ID, duplicate decision, spam rule, notification claim, or response-time guarantee. Validation/rate-limit failures use stable existing machine codes, Persian messages, request IDs, private/no-store headers, and `Retry-After` where applicable.

## Workflow

New submissions start `NEW`, `NORMAL`, and unassigned. Allowed transitions are centralized and explicitly tested. `SPAM` and `ARCHIVED` are distinct retained states. Resolved requests may be explicitly reopened to `OPEN`; archive may restore to `OPEN`; spam may restore to `OPEN`. Invalid/no-op changes are rejected consistently.

`contacts.update` protects status, priority, assignment, and append-only notes. Assignment targets are queried server-side from active users who currently hold `contacts.update`; arbitrary users are rejected. Notes are 2–4,000 character internal plain text and never copied into audits or future learner history. Every status, priority, assignment, and note mutation uses authentication, same-origin validation, strict input parsing, a server lookup/transition check, a transaction, request ID, and bounded audit metadata.

## Admin experience and privacy

`/admin/contacts` is dynamic, private/no-store, noindex, and requires `contacts.view`. It supports URL-based bounded search, status, priority, assignee, course, preferred method, date range, guest/authenticated, sort, and pagination. The list selects no full message, displays the full operational contact phone to authorized staff, and uses responsive cards rather than an unbounded client table.

`/admin/contacts/[contactId]` requires `contacts.view` and shows operational contact fields, full escaped message, minimal linked-user state, current published/archived course context plus snapshot, UTM attribution, lifecycle timestamps, assignment, immutable histories, and notes. It never exposes roles, OTPs, sessions, SMS delivery, placement answers, or raw database JSON. Full phone/email are visible on detail to `contacts.view` because responding is the permission's purpose; list/export phone remains masked.

Dashboard counts for new, operationally open, and unassigned requests are queried only when the viewer has `contacts.view`. No trend, SLA, or response-time claim is fabricated.

## Anti-spam and abuse policy

Layered protection uses strict payload/field limits, the existing limiter abstraction, HMAC phone/network/user/global keys, a honeypot, published-course validation, same-origin mutation checking, phone-keyed database advisory locking, and short-window HMAC duplicate detection. Honeypot and duplicate cases return generic success to avoid teaching attackers and create no duplicate/contact record. Audits contain only request IDs and bounded reason categories, never phone, email, subject, message, UTM, or honeypot contents.

CAPTCHA is not required and no external anti-spam provider is added. A future CAPTCHA adapter may be introduced only if measured abuse justifies the accessibility/privacy cost. The in-memory limiter is per process and must be replaced by the existing shared-provider boundary before horizontal scaling.

## Export

`GET /admin/contacts/export` requires `contacts.export`, validated filters, and private/no-store headers. It streams a UTF-8 BOM CSV generated in memory for at most the documented row cap and creates no local/object-storage artifact. Included fields are ID, submission date, name, full operational phone, email, subject, status, priority, assignee label, course snapshot, and preferred method. Message, notes, UTM, linked-user/auth/session data, and histories are excluded. Formula-leading text (`=`, `+`, `-`, `@`, including leading whitespace) is prefixed safely before CSV quoting. Every export request is audited by actor, filter summary, and row count only.

## Cache, SEO, audit, and retention

The public contact page may render/revalidate normally but contains no submission data. The API, admin pages/actions, and export are private/no-store. Contact messages never enter analytics, logs, shared cache, URL query strings, or metadata. The public page has a unique Persian title/description/canonical/breadcrumb and no unverified `ContactPoint`, address, map, phone, or social structured data.

Audited events are submission accepted, bounded abuse/rate-limit events where useful, status/priority/assignment changes, note creation, spam/archive/restore transitions, and exports. Submission audits use the record ID and whether it was authenticated/course-related, not personal text.

There is no normal hard-delete action. Archive is reversible retention. User/course/actor deletion nulls relations without erasing the submission/history, while safe course/assignee labels are snapshotted. Final time-based retention and account-deletion/anonymization require owner/legal approval and must preserve audit integrity. Phase 12 may provide owner-only submission history, but never internal notes or hidden spam decisions.

## Seed, migration, operations, and deferrals

The Phase 11 seed changes no permission keys because the required three already exist and are correctly mapped. It creates no users, submissions, messages, contact details, notes, assignments, or channels. Run it twice after the focused migration and verify contact tables remain empty.

Production rollout is manual after backup, migration SQL review, and confirmation of privacy/export access. Build and start never migrate. No production database was accessed. No SMS/email confirmation is sent, no provider SDK is added, and the Phase 5 SMS architecture remains unchanged. Contact attachments are absent; production object storage and the media provider remain unchanged.

Phase 12 contact history, Phase 13 verified contact settings/content, legal copy, full student dashboard, enrollment, payment, CMS domains, newsletter, chat, teacher portal, classroom, providers, analytics, and attachments are explicitly deferred.
