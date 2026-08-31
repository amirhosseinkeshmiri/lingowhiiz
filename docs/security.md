# Security Foundation

## Implemented in Phase 1

- Environment variables are parsed server-side with an actionable, value-redacting error.
- Production requires a valid `APP_URL`; no database or vendor secret is prematurely required.
- Application errors have stable codes, safe public representations, and hide unexpected details.
- Structured logs recursively redact keys resembling credentials, sessions, OTPs, tokens, API keys, phone numbers, and email addresses.
- Request IDs accept only 8–128 constrained ASCII characters; invalid upstream values are replaced with a cryptographically generated UUID.
- Global headers enforce an application-owned Content Security Policy, disable MIME sniffing and framing, constrain referrers and browser permissions, isolate opener/resource contexts, and remove the framework disclosure header. Production adds one-year HSTS for the application host.
- API and health responses are explicitly non-cacheable.
- Server configuration and logging modules import `server-only`.

Safe log metadata includes request IDs, stable internal event names, status codes, durations, non-personal counters, and coarse operational state. Never log authorization headers, cookies, passwords, OTPs, tokens, session IDs, API keys, phone numbers, email addresses, request bodies, or unreviewed provider responses.

## Content Security Policy

The enforced project-wide policy defaults to same-origin resources, forbids objects and frames, restricts forms and base URLs to self, and permits only the `data:`/`blob:` sources required by current images, fonts, and workers. Production includes `upgrade-insecure-requests` and excludes `unsafe-eval`; development alone permits eval and websocket connections required by Next.js tooling. The current Next.js rendering model still requires `unsafe-inline` for scripts/styles. Replacing that allowance with per-request nonces is a future architecture change and must be validated across static, dynamic, and cached routes before rollout.

## Phase 5 authentication controls

Mobile identity is normalized to Iranian E.164 form. Development codes use configured cryptographic generation; production MeliPayamak codes are accepted only as 6–12 ASCII digits and immediately converted to a challenge-bound, secret-backed HMAC. Plaintext OTPs never enter PostgreSQL, logs, audits, or HTTP responses. Attempts, expiry, replacement, cooldown, single-use consumption, advisory locks, serializable transactions, and layered rate limits resist replay and concurrency. Responses do not disclose account existence.

`SMS_OTP_ENDPOINT` is a server-only secret because its path contains the MeliPayamak credential. Runtime validation requires HTTPS, the exact `console.melipayamak.com` hostname, no URL credentials/query/fragment/nonstandard port, and redirects disabled. Native TLS verification remains enabled. Requests have an abortable timeout; response bodies are capped at 4 KiB and must be JSON objects containing a 6–12 digit string code. Provider bodies, status text, endpoint, code, and full phone are never logged. Operational logs contain only provider name, operation, outcome, safe category/status/duration, and request ID. Every provider/configuration/persistence failure invalidates or avoids a usable challenge and returns the existing non-exposing public error contract.

Opaque 256-bit session tokens are cookie-only; only hashes are stored. Cookies are HttpOnly, SameSite=Lax, path-scoped, bounded, and Secure with a `__Host-` prefix in production. Login rotates sessions. Logout is POST-only with same-origin validation, revocation, and idempotent cookie clearing. Authentication responses/pages are private and no-store/noindex. See `docs/authentication.md`.

Phase 6 authorization is server-only and database-backed. Typed permission checks protect pages and APIs independently of hidden navigation. Admin routes are dynamic, private, and noindex. Specialist roles use explicit least-privilege grants; duplicate assignments are constrained. The super-administrator command requires an existing OTP-authenticated identity, explicit confirmation, environment/database validation, and an audit record. It provides no magic override or credential bypass. See `docs/authorization.md`.

## Deferred controls

A distributed rate-limit adapter, verified Runflare proxy/IP handling, database-role enforcement, automated privacy retention, consent records, and security monitoring remain deployment work. Selecting `RATE_LIMIT_PROVIDER=shared` now fails closed because the repository has no shared adapter; the bounded in-memory implementation is explicitly single-process only. Production CSP is enforced, while nonce-based removal of its remaining inline allowances remains deferred.

Phase 8 image uploads accept JPEG, PNG, and WebP only after MIME, magic-byte, byte-size, and dimension checks; filenames are metadata only and opaque storage keys are generated server-side. SVG, remote URL import, arbitrary paths, and base64/database binary storage are absent. Alt text is required for meaningful ready assets. Referenced media cannot be deleted. Mutations use allowlisted schemas, live permissions, same-origin checks, transactions, normalized errors, and non-sensitive audit metadata. Production media stays inside the configured `/data` persistent-disk root, uses atomic writes, and is delivered through an allowlisted same-origin streaming route; missing or unwritable storage fails media operations closed without exposing absolute paths.

## Public shell

Public configuration is static, typed, and contains no environment values or contact placeholders. Navigation uses only registry-owned relative URLs; no raw HTML, open redirect, external target, or fake link exists. The mobile drawer makes background main/footer content inert while open, restores it on cleanup, locks body scrolling, and exposes no operational data. Existing security headers, safe errors, and request-ID behavior are unchanged.

The Phase 7 homepage adds project-owned structured static content and conservative JSON-LD escaped before inline rendering. It introduces no form, rich text, external embed, analytics, personal data, authenticated content, or new client boundary. Canonical metadata uses validated `APP_URL`; organization schema omits unverified contact, address, logo, rating, and social fields.

## Database foundation

Database URLs are server-only, fail closed in production, and are never returned publicly. Runtime and migration credentials should be separate least-privilege roles with SSL and allowlisting where Runflare supports them. Prisma query logging is disabled; error logs use safe stable events.

Only hashes are stored for session tokens, OTP codes, and SMS recipients. SMS bodies, raw provider payloads, provider-generated plaintext codes, credentials, and authentication secrets are prohibited. Audit JSON is bounded safe metadata, not a personal-data dump. Historical OTP, SMS, and audit references use `SetNull` instead of accidental cascades. Seeds contain reference data only; migrations are manual and never run at boot. Encryption at rest is not claimed until provider configuration is verified.

## Canonical document and source content

The canonical DOCX stays under `docs/sources`, never `public`, and is not routed or downloadable by the application. Its author metadata is documentation-only and is not exposed in UI. Source-requested contacts, social feeds, chat, newsletters, payment, recordings, certificates, and claims require privacy/security/provider review before implementation. No unverified personal data or contact information was transferred into application copy.

## Placement data

Correct answers, explanations, thresholds, review notes, and raw learner identity are private. Learner preview uses an allowlisted DTO recursively tested to contain no `isCorrect` field. Attempt filters are bounded, list identity is masked, detail access is permission-gated, mutations retain same-origin validation, and audit payloads remain bounded.

Phase 10 treats results as personal educational records. Learner pages/APIs are owner-only and private/no-store; URLs contain neither phones nor scores. The learner policy is no answer-key review. Logs and audits exclude prompts, option/answer content, correctness, scores, phones, and note content. Retention and account-deletion automation await an approved anonymization and legal-retention policy.

## Phase 11 contact privacy and abuse controls

Contact submissions are personal data: name, canonical phone, optional email, message, response preference, user/course links, attribution, assignment, notes, and histories. Public input is strict/bounded plain text; React escaping prevents stored XSS execution and no Markdown/rich HTML is rendered. Public mass-assignment fields are rejected. Operational list/detail phones require `contacts.view`, full CSV export additionally requires `contacts.export`, and internal notes never enter a public query. Private routes/export use no-store and noindex. Audit and rate-limit metadata contain identifiers/categories only—never message/note text, full phone/email, UTM payloads, tokens, or session/OTP data.

Layered contact abuse controls reuse the existing limiter with HMAC phone/network/user keys plus global protection, a silent honeypot policy, actual-byte payload limits, published-course checks, same-origin mutation validation, and a five-minute HMAC duplicate window under a phone advisory lock. Duplicate/honeypot responses are generic. CAPTCHA is not used. The memory limiter and `untrusted-network` fallback are conservative single-process boundaries and must be replaced/verified before horizontal scaling or trusted proxy use.

## Phase 12 learner account privacy

All learner account routes authenticate on the server, render dynamically, opt out of indexing, and keep personal queries outside public caches. Placement result ownership is the existing attempt/user relationship. Contact list and detail ownership requires the persisted authenticated `userId`; guest submissions and phone-number matches are never adopted. Contact DTOs exclude priority, assignment, staff identity, internal notes and histories, attribution, moderation details, and anti-abuse metadata. Foreign opaque IDs resolve as not found.

The normalized phone remains the immutable authentication identity and is shown in full only to its owner or explicitly authorized operational administrators. Learners may edit only nullable Persian `firstName` and `lastName`; the action derives ownership from the verified server session, rejects extra fields, applies bounded Persian-name validation, enforces same-origin submission, and audits field names without values. The public header resolves the database session on the server and receives no phone/session token. Session expiry/revocation redirects through the existing safe login return path. Public course cache entries may still describe published courses, but the private relationship between a learner result and its recommendations is never cached publicly.

## Phase 13 content publication security

Content administration reuses live `content.view` and `content.edit` authorization on every route and mutation, plus the existing same-origin action check. Public queries select `PUBLISHED` records only; blog queries additionally require a non-future publication timestamp, so guessed draft/archive slugs resolve as not found and drafts never enter public cache or sitemap output. IDs remain admin-only while public articles use validated unique slugs.

Article bodies use a bounded Markdown subset rendered into React nodes without HTML parsing or `dangerouslySetInnerHTML`. Script/event attributes, unsafe URL schemes, iframe/object/embed/SVG payloads, raw HTML, and malformed markup remain escaped text. Audit records contain IDs, slug, safe field names, order, and status transitions—not article bodies, FAQ answers, or testimonial quotes. Unexpected Prisma errors return generic form failures.

Testimonials are potentially personal published content. The database stores only an optional display name, optional context/date, and quote; it stores no contact details and makes no consent claim. Staff must verify authorization/consent operationally before publishing because Phase 13 does not implement a consent ledger. Public testimonial records are cached only after publication and the homepage omits the section when none exist.

## Phase 14 hardening verification

Phase 14 requires an Origin header matching `APP_URL` for cookie-authenticated mutations and public contact submission; missing, malformed, and foreign origins fail before domain work. OTP request/verification remains origin-independent because it does not consume an authenticated cookie, accepts JSON only, and has dedicated identity/network/global abuse controls. Safe return paths reject encoded separators and control characters.

Unexpected Prisma, validation, or implementation errors at Server Action boundaries now map to bounded public messages; logs retain only stable, redacted operational metadata. Contact plain text rejects unsafe controls and CSV export neutralizes formula prefixes even after control/zero-width prefixes. Published Markdown links reject protocol-relative, backslash, control-prefixed, and non-allowlisted schemes. Local media directory configuration must be relative and traversal-free, and only generated UUID image keys reach local filesystem resolution.

The memory rate limiter has a fixed entry ceiling and prunes expired entries before failing closed under cardinality exhaustion. Forwarded client addresses use strict IP parsing and remain ignored unless the owner explicitly enables the loopback-only trusted-proxy mode. Runtime configuration validates an origin-only HTTP(S) `APP_URL`, HTTPS for non-loopback production, token-safe cookie names, meaningful OTP secret entropy length, and fail-closed production provider choices.
