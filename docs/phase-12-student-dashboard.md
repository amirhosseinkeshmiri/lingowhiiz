# Phase 12 Student Dashboard

## Goals and boundaries

Phase 12 turns `/account` into a coherent Persian-first private learner area using only approved persisted domains. It shows account identity, placement attempts/results, result-derived published course recommendations, and authenticated contact submissions. It does not create an LMS, enrollment, payment, saved-course, messaging, notification, grade, attendance, or certificate system.

The implementation uses the existing Prisma schema unchanged. No environment variable, dependency, storage adapter, SMS adapter, role, permission, placement rule, or contact workflow changed.

## Account information architecture

The learner area has these routes:

- `/account`: overview of current real account, placement, recommendations, and recent contacts.
- `/account/placement-tests`: owner-scoped, newest-first, ten-item placement history with bounded pagination and state-appropriate actions.
- `/account/contacts`: owner-scoped, newest-first, ten-item contact history with bounded pagination.
- `/account/contacts/[submissionId]`: one learner-safe contact detail selected by both opaque ID and authenticated owner ID.
- `/account/profile`: editable nullable Persian first/last names plus the owner's read-only full phone identity and account creation date.

The existing `/placement-test/results/[attemptId]` route remains the canonical result detail. Phase 12 links to it rather than duplicating scoring or result presentation under `/account`.

## Security, authorization, and privacy

The account layout and every data-owning page resolve the user from the existing server session. Route identifiers never establish ownership. Placement result queries use `attempt.id + attempt.userId`; contact details use `submission.id + submission.userId`. A missing or foreign record resolves as not found. Guest contacts and contacts owned by another account do not appear, and phone matching is never used to infer ownership.

Contact queries return explicit learner allowlists. Learners may see their submitted name, masked phone, optional email, subject, message, preferred method, course-title snapshot, learner-safe status, and relevant dates. Priority, assignee, staff identity, internal notes, status/assignment histories, attribution, deduplication values, moderation decisions, and technical metadata are deliberately excluded. Administrative contact behavior remains unchanged.

The editable profile values are nullable `UserProfile.firstName` and `lastName`. Input is trimmed, whitespace-normalized, bounded to 2–60 characters when present, restricted to Persian/Arabic-script letters and ordinary name separators, stored under the authenticated session user ID, and audited by field name without storing values. The owner sees the full normalized phone in local display format, but it cannot be edited because no verified phone-change/re-verification workflow exists.

Session expiry and revocation continue through the established session guard: stale personal data is not rendered and unauthenticated access redirects to `/login` with a safe return path. Logout remains the existing same-origin POST, database revocation, and cookie-clearing flow.

## Private/public cache boundary

Account routes are request-time dynamic and carry private `noindex`, `nofollow`, `noarchive`, and `nosnippet` metadata. Personal queries are request-scoped Prisma calls and are never wrapped in public cache entries. Recommendation association stays private: it begins from the learner-owned result snapshot, and only courses still published are linked. Public catalog caching and public course pages are unchanged.

## Overview and failure behavior

The overview renders persisted display name when available, otherwise neutral copy, and shows a masked canonical phone. Placement and recent-contact widgets fail independently so one non-critical query does not suppress the other or the verified account header. Errors use learner-safe messages without database details.

The placement section shows the latest own attempt and latest own finalized result. Scores are never recomputed. Active, unexpired attempts can resume through the existing attempt route; completed result links use the secure result route. Recommendations come only from the stored placement result snapshot and are filtered against current `PUBLISHED` courses. No match score, popularity, enrollment, urgency, rating, or AI claim is fabricated.

## Placement and contact history

Placement history uses the existing `(userId, startedAt)` index, a count, and one page query selecting only display fields. Requested pages are positive bounded integers and out-of-range pages resolve to the last page. Current time is considered before offering resume, so an active-state row whose expiry has passed is presented as expired and has no invalid resume action. Raw enums are never displayed.

Contact history uses the existing `(userId, submittedAt)` index, the same safe pagination policy, and learner-safe selects. Statuses are translated into public Persian language; internal `SPAM` and `ARCHIVED` distinctions are both presented simply as closed. Detail shows the original learner message without rich-text rendering.

## Responsive, RTL, accessibility, and performance

The private navigation is a compact horizontally scrollable tab row on narrow screens and a simple sidebar from 1024px. It has an explicit landmark label, `aria-current`, visible focus, 44px controls, and keyboard-native links. Content remains server-rendered; only active-navigation detection, the existing logout control, profile action state, and route error reset use client JavaScript.

Logical CSS properties preserve RTL. Phone and mixed technical values use isolated direction. Lists reflow into cards rather than tables, status is always written as text, actions expand safely at narrow widths, and pagination wraps. Existing reduced-motion and design tokens apply unchanged.

Queries are bounded, select only required fields, and avoid N+1 loops. Overview performs bounded independent domain reads; recommendation publication filtering reuses the existing result query. No dependency, font, image, animation system, or analytics client was added.

## Database and environment impact

`Database Changes: None`

- Prisma schema unchanged.
- Migrations unchanged and no migration generated.
- Environment changes: none.
- Production migrations remain a manual owner operation (`npx prisma migrate deploy`).
- Production SMS and object storage remain deferred and unchanged.

## Deferred student-panel functionality

Course enrollment/My Courses, saved or favorite courses, payments, grades, attendance, certificates, notifications, messaging, account deletion, device management, MFA, phone changes, and preference centers remain deferred. They require approved persisted domains, ownership/authorization policies, evidence sources, and retention rules before learner UI is appropriate.
