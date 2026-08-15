# Phase 14 — Security Hardening Report

## Scope and method

This phase reviewed dependencies, authentication/OTP/session behavior, cookie policy, RBAC, learner and contact ownership, mutation origins, stored/public content rendering, caching, headers/CSP, rate limiting and proxy trust, logs/audits, validation, Prisma query construction, media filesystem boundaries, redirects, environment validation, admin exports, and existing security tests through Phase 13. No production service, migration, seed, SMS provider, or object store was accessed.

## Findings

| Severity | Finding                                                                                                                                                                   | Resolution                                                                                                                                                                                                  |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| High     | The production dependency tree contained four high advisories through Next.js/PostCSS/Sharp/Nanoid, including file-disclosure/path-traversal and image-processing issues. | Updated Next.js and its lint config to 16.3.1, which carries fixed PostCSS/Sharp versions, and pinned the transitive Nanoid line to 3.3.18 with an npm override. A fresh npm audit reports zero advisories. |
| Medium   | Global policy lacked an enforced CSP, HSTS, and modern cross-origin isolation headers.                                                                                    | Added an enforced environment-aware CSP, production HSTS, COOP/CORP, stricter referrer/permissions policy, framing denial, and explicit private cache headers.                                              |
| Medium   | `RATE_LIMIT_PROVIDER=shared` appeared configurable although no adapter existed, while the in-memory map had no cardinality bound.                                         | Shared selection now fails configuration validation. The memory store is bounded, opportunistically prunes expired entries, and fails closed at capacity.                                                   |
| Medium   | Several Server Actions could return raw unexpected database/implementation messages.                                                                                      | Added a centralized bounded mapper; expected public application errors remain actionable while Prisma/unexpected details are hidden.                                                                        |
| Medium   | Same-origin checks accepted an absent Origin header at authenticated/public mutation boundaries.                                                                          | Centralized strict Origin validation and applied it to existing Server Actions, logout, placement mutations, and public contact submission. Missing/malformed/foreign origins fail closed.                  |
| Medium   | CSV formula neutralization could be bypassed with control or zero-width prefixes.                                                                                         | Expanded prefix detection and tests for all formula operators across whitespace, C0/C1, and zero-width prefixes; contact required text rejects unsafe controls.                                             |
| Low      | Published Markdown links could preserve protocol-relative or backslash/control-prefixed targets.                                                                          | Reject those forms and retain only allowlisted local/HTTP(S)/mail/tel targets; adversarial rendering tests cover raw HTML and unsafe schemes.                                                               |
| Low      | Return-path filtering did not explicitly reject all encoded separators/control forms.                                                                                     | Added raw/encoded/double-encoded delimiter and control rejection tests and policy.                                                                                                                          |
| Low      | Production URL, cookie-name, OTP-secret, and local-media-directory validation accepted unnecessarily broad forms.                                                         | Restricted URLs to safe origins/HTTPS in production, cookie names to valid tokens, secrets to meaningful bounded length, and local directories to relative traversal-free values.                           |
| Low      | Local media key validation and test coverage were broader than generated storage-key needs.                                                                               | Only generated UUID JPEG/PNG/WebP keys can resolve filesystem paths; traversal/absolute/control inputs are rejected.                                                                                        |
| Low      | Redaction-key coverage omitted several sensitive database/content/recipient naming families.                                                                              | Expanded recursive redaction and tests without adding sensitive values to logs or audits.                                                                                                                   |

Finding count: 0 critical, 1 high, 5 medium, 5 low.

## Verified controls

- OTPs use cryptographic randomness, challenge-bound secret HMACs, bounded expiry/attempt/cooldown, transactional/advisory locking, one-time consumption, generic enumeration-resistant responses, and no plaintext persistence/logging.
- Sessions use opaque 256-bit tokens with only HMAC lookup hashes stored. Login revokes prior sessions; logout is POST-only, same-origin, revoking, and cookie-clearing. Live database authorization makes expiry, revocation, user status, and role changes effective on the next request.
- The production cookie is `__Host-` prefixed, Secure, HttpOnly, SameSite=Lax, Path `/`, has no Domain, and has bounded lifetime.
- Permission checks occur server-side at pages, APIs, actions, exports, and domain services. Navigation visibility is not treated as authorization. Learner placement/contact queries include the authenticated owner ID and foreign opaque IDs resolve as not found.
- Placement answers are checked against the exact version/question/option, scoring remains server-side, and learner DTOs omit keys, correctness, thresholds, review notes, and internal weights.
- Contact export is permission-gated, bounded, masked, formula-neutralized, audited, delivered as an attachment, and never persisted as a file.
- Prisma raw SQL usage is limited to tagged parameterized queries for health/advisory locks; no unsafe raw-query APIs or user-built SQL were found.
- No server-side remote fetch/import, webhook relay, proxy endpoint, SVG upload, or arbitrary filesystem/download path exists. Production SMS and media providers remain deliberately fail closed.
- Public cache helpers select published records only. Account/admin/auth/placement-result/contact/API boundaries remain dynamic and no-store; private data is not placed in public caches or the sitemap.

## Accepted and deployment risks

- The CSP retains `unsafe-inline` for the current Next.js rendering/style model. Production excludes `unsafe-eval`; migrating to per-request nonces is deferred because it changes rendering/caching architecture.
- In-memory rate limiting is single-process. Horizontal production scaling is blocked on a real shared adapter. The `shared` enum cannot silently fall back.
- Runflare proxy overwrite/trust behavior remains unverified. Forwarded addresses are ignored by default; `loopback` is valid only behind a verified local reverse proxy.
- Production SMS and durable object storage are unimplemented and fail closed. No credentials or fake adapters were added.
- Operational controls—least-privilege database roles, TLS/allowlists, backup restoration, retention/deletion schedules, testimonial consent evidence, monitoring/alerts, and incident response—require owner/provider verification.
- HSTS is host-only and is not preloaded. The owner must verify full subdomain TLS coverage before considering either broader directive.

## Database and deployment impact

There is no Prisma schema or migration change. Install/build/start hooks still do not migrate or seed. Production migration remains the manual owner command `npx prisma migrate deploy`. The default `npm run build` and Runflare runtime behavior remain unchanged.
