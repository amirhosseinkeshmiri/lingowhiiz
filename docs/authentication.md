# Mobile OTP Authentication — Phase 5

Authentication is project-owned. Route handlers validate HTTP input; `src/features/auth/application` owns workflows and transactions; `domain` owns Iranian-phone, OTP/session cryptography, and safe return paths; `infrastructure` owns cookies, network identity, rate limits, and SMS adapters; React owns presentation state only. `/account` is the dynamic, noindex learner dashboard; Phase 12 account queries remain owner-scoped while Phase 6 owns administrative authorization.

The routes are `POST /api/auth/otp/request`, `POST /api/auth/otp/verify`, `POST /api/auth/logout`, and `GET /api/auth/session`. Responses are private/no-store and carry request IDs. Protected pages resolve database sessions server-side. Return paths accept only internal same-origin paths.

Accepted phone forms are `09xxxxxxxxx`, `989xxxxxxxxx`, and `+989xxxxxxxxx`, including Persian/Arabic digits and only spaces or hyphens as separators. All become `+989xxxxxxxxx`; malformed lengths, prefixes, punctuation, and ambiguous forms are rejected.

The development provider generates the configured six-digit default with Node cryptographic randomness, preserving leading zeroes. The production MeliPayamak API generates its own numeric code and returns it to the server after sending; verification accepts the narrow 6–12 digit range needed to preserve the existing six/eight-digit policy and the documented ten-digit provider response without truncation. Only a challenge-bound HMAC-SHA-256 using `OTP_HASH_SECRET` is stored; comparison is timing-safe. Defaults are five-minute expiry, five attempts, and 60-second resend cooldown. New challenges replace active predecessors. PostgreSQL advisory locks and short serializable transactions prevent parallel replacement and double consumption. Plaintext OTPs are never persisted.

`SmsProvider` keeps development and production behavior isolated. The development adapter retains nothing and exposes a code only when `SMS_DEVELOPMENT_EXPOSE_OTP=true`, to the local process terminal; both are rejected in production. Tests inject in-memory providers/transports. `SMS_PROVIDER=production` selects the native-fetch MeliPayamak adapter and lazily requires secret `SMS_OTP_ENDPOINT` only when SMS is exercised. It posts only the converted `09...` recipient, rejects redirects and untrusted endpoint origins, validates a bounded JSON response, and uses an abortable `SMS_TIMEOUT_MS` with no automatic retry because provider idempotency is unknown. Only bounded delivery metadata is stored.

The request transaction first rate-limits and reserves an expired, unusable challenge under the phone advisory lock. Its cooldown blocks a second provider call while the network request is outstanding. After a valid provider code returns, a second short locked transaction derives and persists its challenge-bound HMAC, activates expiry, and marks delivery sent. Any provider, validation, or finalization failure invalidates the challenge. Verification cannot use the pending placeholder. See `docs/production-sms-melipayamak.md`.

Layered limits use HMAC-derived phone/network keys plus a global bucket. The memory adapter is single-process development/test protection only. Production needs a reviewed shared-store implementation before horizontal scaling. `TRUST_PROXY=false` trusts no forwarding header; change it only after verifying Runflare overwrites the exact proxy chain.

Sessions use 256-bit opaque random tokens and store only lookup hashes. Login revokes prior sessions. The cookie is HttpOnly, SameSite=Lax, path `/`, bounded, and gains `Secure` plus `__Host-` in production. Logout is POST-only, checks Origin when supplied, revokes the database record, and clears the cookie idempotently. Future authenticated mutations must reuse same-origin protection; CORS alone is insufficient.

Expired sessions/OTPs are rejected immediately without cleanup jobs. Future retention jobs may delete expired challenges, sessions, deliveries, and old audits. Mobile numbers, hashes, delivery metadata, rate identifiers, and audits are sensitive; none belong in URLs, analytics, logs, or provider payload archives. Authentication does not imply marketing consent.

For local testing, set a unique 32+ character `OTP_HASH_SECRET`, a disposable PostgreSQL URL, seed the `student` role, and select `SMS_PROVIDER=development`. Enable `SMS_DEVELOPMENT_EXPOSE_OTP=true` only for an isolated manual session and never capture or commit its terminal output. Automated tests never call real SMS.

Production requires HTTPS, PostgreSQL, `APP_URL`, `OTP_HASH_SECRET`, `SMS_PROVIDER=production`, a newly rotated secret `SMS_OTP_ENDPOINT`, and a distributed limiter if more than one replica runs. The production adapter is implemented but must not be called operational until the owner configures the rotated endpoint and performs the documented manual smoke test. If a secret is exposed, rotate it, invalidate active OTP challenges, revoke sessions when session material may be affected, rotate vendor/store credentials, and review redacted audit events.

Phase 6 resolves roles and permissions from PostgreSQL on each server request; neither is added to the session cookie. Normal OTP login still assigns only `student`. MeliPayamak only generates/delivers the OTP; Lingowhiiz continues to own challenges, verification, sessions, status checks, and authorization.

## Placement return paths

Guests entering a placement start route are sent to OTP login with a validated internal return path and return to the same test slug. Every placement operation derives user identity from the session; no placement payload accepts a phone number or user ID.

## Phase 11 guest and authenticated contact behavior

Contact submission remains available to guests. When a valid session exists, the server links its user ID automatically and may prefill canonical phone/display name; the client never submits an identity selector and phone matching never creates or merges an account. The existing private-identifier HMAC primitive derives contact rate/dedup keys under separate domain labels. No contact confirmation SMS is sent; the MeliPayamak adapter is used only by authentication OTP requests.
