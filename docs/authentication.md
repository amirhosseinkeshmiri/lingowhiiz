# Mobile OTP Authentication — Phase 5

Authentication is project-owned. Route handlers validate HTTP input; `src/features/auth/application` owns workflows and transactions; `domain` owns Iranian-phone, OTP/session cryptography, and safe return paths; `infrastructure` owns cookies, network identity, rate limits, and SMS adapters; React owns presentation state only. `/account` is the dynamic, noindex learner dashboard; Phase 12 account queries remain owner-scoped while Phase 6 owns administrative authorization.

The routes are `POST /api/auth/otp/request`, `POST /api/auth/otp/verify`, `POST /api/auth/logout`, and `GET /api/auth/session`. Responses are private/no-store and carry request IDs. Protected pages resolve database sessions server-side. Return paths accept only internal same-origin paths.

Accepted phone forms are `09xxxxxxxxx`, `989xxxxxxxxx`, and `+989xxxxxxxxx`, including Persian/Arabic digits and only spaces or hyphens as separators. All become `+989xxxxxxxxx`; malformed lengths, prefixes, punctuation, and ambiguous forms are rejected.

Six numeric digits are generated with Node cryptographic randomness, preserving leading zeroes. Only a challenge-bound HMAC-SHA-256 using `OTP_HASH_SECRET` is stored; comparison is timing-safe. Defaults are five-minute expiry, five attempts, and 60-second resend cooldown. New challenges replace active predecessors. PostgreSQL advisory locks and short serializable transactions prevent parallel replacement and double consumption. Plaintext OTPs are never persisted.

`SmsProvider` is vendor-neutral. The development adapter retains nothing and exposes a code only when `SMS_DEVELOPMENT_EXPOSE_OTP=true`, to the local process terminal; both are rejected in production. Tests inject an in-memory sink. The production placeholder fails safely until an approved vendor exists. Sends use a bounded timeout and no automatic retry because provider idempotency is unknown; only bounded delivery metadata is stored.

Layered limits use HMAC-derived phone/network keys plus a global bucket. The memory adapter is single-process development/test protection only. Production needs a reviewed shared-store implementation before horizontal scaling. `TRUST_PROXY=false` trusts no forwarding header; change it only after verifying Runflare overwrites the exact proxy chain.

Sessions use 256-bit opaque random tokens and store only lookup hashes. Login revokes prior sessions. The cookie is HttpOnly, SameSite=Lax, path `/`, bounded, and gains `Secure` plus `__Host-` in production. Logout is POST-only, checks Origin when supplied, revokes the database record, and clears the cookie idempotently. Future authenticated mutations must reuse same-origin protection; CORS alone is insufficient.

Expired sessions/OTPs are rejected immediately without cleanup jobs. Future retention jobs may delete expired challenges, sessions, deliveries, and old audits. Mobile numbers, hashes, delivery metadata, rate identifiers, and audits are sensitive; none belong in URLs, analytics, logs, or provider payload archives. Authentication does not imply marketing consent.

For local testing, set a unique 32+ character `OTP_HASH_SECRET`, a disposable PostgreSQL URL, seed the `student` role, and select `SMS_PROVIDER=development`. Enable `SMS_DEVELOPMENT_EXPOSE_OTP=true` only for an isolated manual session and never capture or commit its terminal output. Automated tests never call real SMS.

Production requires HTTPS, PostgreSQL, `APP_URL`, `OTP_HASH_SECRET`, an implemented production SMS provider, and a distributed limiter if more than one replica runs. If a secret is exposed, rotate it, invalidate active OTP challenges, revoke sessions when session material may be affected, rotate vendor/store credentials, and review redacted audit events.

Phase 6 resolves roles and permissions from PostgreSQL on each server request; neither is added to the session cookie. Normal OTP login still assigns only `student`. The production SMS provider boundary remains unchanged and vendor integration remains deferred until official owner-supplied documentation is available.

## Placement return paths

Guests entering a placement start route are sent to OTP login with a validated internal return path and return to the same test slug. Every placement operation derives user identity from the session; no placement payload accepts a phone number or user ID.

## Phase 11 guest and authenticated contact behavior

Contact submission remains available to guests. When a valid session exists, the server links its user ID automatically and may prefill canonical phone/display name; the client never submits an identity selector and phone matching never creates or merges an account. The existing private-identifier HMAC primitive derives contact rate/dedup keys under separate domain labels. No contact confirmation SMS is sent and the production SMS adapter is unchanged.
