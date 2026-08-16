# Phase 18 Release Candidate

## Phase 18 Summary

Phase 18 audited the post-Phase-17 repository, exercised every supported release gate, corrected three current-facing documentation contradictions, removed one local ignored macOS artifact, and fixed two E2E-only determinism defects found by the focused repeat pass. No business behavior, runtime contract, dependency, Prisma schema, migration, authentication rule, scoring rule, or deployment command changed. All database work used a disposable PostgreSQL 18 cluster bound to loopback; no production service was accessed.

## Release Candidate Baseline

- Branch: `main`
- Audited Git SHA: `1604a2da17f86742509682ab2aa9cfe9d647ee0c`
- Audited commit subject: `chore: prepare runflare production deployment`
- Initial working tree: clean and aligned with `origin/main`
- Canonical DOCX Git blob: `dff0b2e589f22603356b03493e41978f89293224`, unchanged from its introduction in `00d7b1505c365d2b4baadcb811c69a646b19a375`
- Canonical DOCX SHA-256: `5cce3cd1214fe5cd12f081bd9f06983994e90e0ae72d55f1cde58c0feb6e46a3`

The owner must record the final Phase 18 commit SHA after reviewing and committing the expected diff.

## Release Candidate Decision

`CODE RELEASE CANDIDATE: GO`

`PUBLIC PRODUCTION LAUNCH: NO-GO`

The code gate is green. Public launch remains blocked by owner/platform operations and the absent production SMS adapter; repository readiness does not authorize deployment or production migration.

## Test Inventory

- Unit: 37 files, 170 tests, no skips.
- Integration: 9 files, 31 tests, no skips when supplied the guarded disposable database.
- E2E: 13 specs, 36 base cases across 9 viewport projects, 324 scheduled cases, 307 passes, and 17 intentional applicability skips.
- Viewports: 320, 360, 375, 390, 414, 768, 1024, 1280, and 1440 pixels.
- Axe: 21 base scan call sites across 11 E2E specs, covering public, authentication, account, admin, catalog, content, placement, and design-system surfaces.
- Dedicated `e2e/security.spec.ts`: 2 base cases, expanded across the viewport matrix. Security assertions also live in auth, admin, account, contact, content, placement, and unit/integration suites.

## Unit Tests

`npm run test` passed 37 files and 170 tests in the final 4.72-second run. Coverage for the configured `src/config` and `src/server` scope was:

| Metric     | Coverage         |
| ---------- | ---------------- |
| Statements | 77.67% (174/224) |
| Branches   | 83.73% (175/209) |
| Functions  | 66.66% (46/69)   |
| Lines      | 78.71% (159/202) |

No hanging worker or unhandled-promise warning was observed.

## Integration Tests

`npm run test:integration` passed 9 files and 31 tests in the final 1.49-second run against `lingowhiiz_test_phase18` on `127.0.0.1:55433`. Auth, sessions, RBAC, placement, contacts, account, catalog, content, health, and database constraints were exercised. An initial database named without a distinct `test` segment was correctly rejected by the safety guard; the suite was rerun against the compliant disposable database with no skips.

## E2E Tests

`npm run test:e2e` completed its final run in 3.3 minutes:

- Passed: 307
- Skipped: 17 intentional viewport/applicability skips
- Failed: 0
- Retries: 0; local configuration does not enable retries

The suite covered all nine established widths. The recurring `NO_COLOR`/`FORCE_COLOR` Node warning is test-runner environment noise and did not correspond to a browser or application failure.

## Flaky Test Verification

Auth, account, admin, placement execution/administration, contacts, content, and security specs were repeated three times on `desktop-1280` with `--retries=0`.

The repeat pass found and fixed two test-only defects:

1. Account Axe scans could run after page content appeared but before streamed route metadata supplied a non-empty title. The test now waits for a non-empty title before each scan.
2. Repeated placement journeys used unique users but a shared placement-test slug. The fixture slug now includes the existing worker-specific suffix.

After these corrections, all 45 repeated cases passed in 43.7 seconds. No remaining nondeterminism was observed.

## Authentication / Session

Unit, integration, and browser coverage remained green for phone normalization, OTP request/verify, wrong and expired codes, resend cooldown, maximum attempts, one-time challenge consumption, session creation/revocation, logout, inactive-session guards, and protected return paths. Sessions remain opaque browser tokens stored by HMAC lookup, with production secure/HTTP-only/host-cookie rules, bounded expiration, revocation, and live-role authorization. No password login, bypass, URL token, or production OTP exposure was introduced.

## RBAC / IDOR

Server-side guards remain authoritative for roles, audit, catalog, instructors, branches, placement, contacts, Blog, FAQ, and Testimonials. Navigation filtering remains presentation-only. Integration/E2E coverage verified student denial, specialist boundaries, full administrator behavior, live role removal, account-contact ownership, placement ownership/result isolation, and profile mutation scope. Foreign opaque IDs do not reveal private records.

## Placement

The existing lifecycle remains green: start/resume, persisted randomized order, answer save/reload, expiry, attempt limits, cooldowns, atomic scoring, results/history/recommendations, answer-key secrecy, and ownership. Phase 18 changed only the E2E fixture slug; scoring and business code are unchanged.

## Contacts

Public submission, same-origin enforcement, honeypot, deduplication, bounded rate limiting, learner ownership, admin workflow/history/private notes, bounded export, and spreadsheet-formula neutralization remain covered. No fake public contact detail or production notification was added.

## Content

Draft/publish/archive behavior, published-only Blog detail/sitemap output, safe limited Markdown, ordered FAQ disclosure, and published/unpublished testimonial homepage behavior remain green. The seed still creates no Blog post, FAQ, or Testimonial.

## Account

Overview, placement history, contacts/detail, profile, recommendation presentation, ownership, private caching, and noindex behavior remain green. The account repeat-pass change waits for metadata before Axe and does not change application behavior.

## Admin

Unauthenticated and student access remain denied; representative permission boundaries, live role changes, audit behavior, private caching, responsive navigation, and logout remain covered. No debug, fixture, bootstrap, or credential-bearing browser route exists.

## Security Regression

- Production responses include CSP, HSTS, nosniff, frame denial, strict referrer policy, permissions policy, COOP, and CORP.
- Production CSP contains the documented inline allowances, excludes `unsafe-eval`, adds no wildcard or third-party script origin, and retains `object-src 'none'` and `frame-ancestors 'none'`.
- Same-origin tests reject missing, malformed, and foreign origins at protected mutation boundaries; OTP endpoints retain their separately documented JSON/rate-limit threat model.
- Safe return-path tests reject protocol-relative, backslash, encoded-separator, double-encoding, control, CRLF, and NUL payloads.
- The three `dangerouslySetInnerHTML` sites are limited to structured JSON data and escape `<` as `\u003c`; safe Markdown tests cover raw HTML, unsafe schemes, embeds, SVG, and event payloads.
- Logging searches found no production logging of phone, email, OTP, session token, authorization/cookie, database URL, message/body, testimonial quote, recipient, or API key. The private account error boundary logs only a stable label and framework digest.
- The memory limiter remains capped at 10,000 entries, prunes expiry, and fails closed at capacity. `shared` remains rejected.
- `TRUST_PROXY=false` remains the safe Runflare default.
- Media remains disabled in production; local keys use a strict generated-image filename pattern, traversal is rejected, SVG is rejected by policy, and no remote-import/SSRF path exists.
- Prisma calls remain parameterized through generated APIs. One lazy process-wide client is installed with `globalDatabase.prisma ??= createPrismaClient()`; no per-request constructor was found.
- Public application data uses the existing 300-second cache. Session/account/admin/contact/private-placement data remains outside shared cache and private responses are `no-store`.

No critical or high project-owned security regression was found.

## SEO Regression

Representative production HTML had route-specific non-empty titles for home, About, courses, instructors, Blog, FAQ, contact, placement, and login. Canonical/social/robots/sitemap/structured-data coverage remained green in unit/E2E tests. Private account/admin and design-system surfaces remain noindex. Robots used the build-time loopback origin and excluded account, admin, API, design-system, and private placement paths. Sitemap contained only the 11 intended public static URLs in the empty seeded database; no drafts, private IDs, account/admin/API, or design-system URL appeared. The currently unpaginated published sitemap query remains the documented low-volume operational tradeoff.

## Accessibility Regression

All existing Axe cases passed with no serious/critical project-owned violation. Keyboard coverage includes skip link, header/desktop/mobile navigation, drawer focus containment/Escape/return, FAQ disclosure, forms, pagination, account/admin navigation, placement, and logout. Automated coverage also verifies visible focus, touch targets, reduced motion, RTL, and 200% zoom/reflow. No manual screen-reader-product test was performed or claimed.

## Responsive Regression

The full E2E matrix passed at 320, 360, 375, 390, 414, 768, 1024, 1280, and 1440 pixels across representative public, catalog/detail, Blog/FAQ, contact, placement, account, admin, and design-system surfaces. No tested horizontal overflow or keyboard trap was found. Long/mixed strings are constrained by logical sizing and `overflow-wrap` rules in public content/admin rows; the existing fixture matrix remained green.

## Console / Hydration

A production Chromium pass loaded representative public routes and verified account/admin browser redirects to login. It recorded zero console errors and zero page errors/hydration errors. Sequential navigation cancelled only speculative Next RSC link-prefetch requests with `net::ERR_ABORTED`; every cancellation carried `_rsc` and was caused by the inspection moving to the next route. No required document or asset request failed. Production server output contained no unhandled error, stack trace, connection storm, secret, or duplicate Prisma-construction diagnostic.

## Production Build

The unchanged `npm run build` used Next.js 16.3.1 default Turbopack:

- Compiled successfully in 3.4 seconds.
- TypeScript completed in 4.3 seconds.
- Page data completed with 7 workers.
- Static generation completed 13/13 tasks.
- Static routes: not-found, About, design-system, and robots.
- Database-backed public, private, admin, API, login, homepage, and sitemap routes remained dynamic/request-rendered as classified by Next.
- No webpack fallback and no warning were emitted.
- No database, OTP secret, SMS credential, media credential, migration, or seed was needed.

Two sandbox-constrained attempts stalled with an idle Next child during optimized compilation. The same clean command completed immediately outside that process sandbox, confirming a local execution constraint rather than a project/Phase 18 regression.

## Production-Only Build

In `/tmp`, `NODE_ENV=production npm ci` installed 211 packages, ran Prisma generation, audited 212 packages with zero vulnerabilities, and preserved the lockfile. With only `APP_URL=http://127.0.0.1:3000`, the unchanged default Turbopack build compiled in 4.3 seconds, completed TypeScript in 4.7 seconds, and generated 13/13 static tasks. Tailwind/PostCSS and Prisma generation were available; no test-only runtime dependency, database, SMS, storage, migration, or seed was required.

## Production Start

`npm run start` launched Next.js 16.3.1 on port 3000, bound to the container-compatible network interface, and became ready in 117 ms. It ran no migration, seed, bootstrap, or provider operation. All release smoke routes responded, the 98,163-byte `/logo.png` returned `200 image/png`, and unauthenticated account/admin navigation reached the safe login route.

## Runflare Managed-Builder Simulation

A disposable copy reproduced the observed Runflare flattening by copying the contents of `prisma/` to the application root while preserving the real `prisma/` tree. `NODE_ENV=production npm ci`, `npx tsc --noEmit -p tsconfig.build.json`, Prisma generation, and the unchanged default build all passed. Turbopack compiled in 4.0 seconds, TypeScript in 4.4 seconds, and static generation completed 13/13. `tsconfig.build.json` required no change.

## Health / Readiness

- Healthy database: `/api/health` returned generic 200 `ok`; `/api/health/ready` returned generic 200 `ready`.
- Intentionally unavailable loopback database: liveness remained 200; readiness returned generic 503 `unavailable`.
- Responses were `no-store`, contained only status/timestamp/optional safe version, and exposed no SQL, hostname, credential, or stack.
- The unavailable case emitted one structured warning with environment, safe version, event name, and request ID only.

## Environment Contract Verification

`.env.example`, `src/config/env.ts`, direct `process.env` use, `prisma.config.ts`, Runflare documentation, and the Phase 17 checklist were compared. The 26 documented application variables match the validator with no missing or extra field. Runtime and tooling boundaries remain:

- Build: production `NODE_ENV` and valid `APP_URL`; no runtime secret/database required to compile.
- Runtime: complete production-safe domain configuration, including `DATABASE_URL`, OTP secret, `SMS_PROVIDER=production`, and `MEDIA_STORAGE_PROVIDER=disabled`.
- Prisma CLI: `DIRECT_URL` when supplied, otherwise `DATABASE_URL`.
- Seed/bootstrap: explicit operator command using `DATABASE_URL`.

Invalid production configuration remains covered by unit tests for malformed/insecure URL, insufficient OTP secret, unsafe cookie name, development SMS exposure/provider, local production media, shared limiter, and unsafe local path. No variable was added or loosened.

## Database Changes

None

## Migration Replay

A fresh disposable PostgreSQL 18 database replayed all six migrations in order:

1. `20260802105254_init_database_foundation`
2. `20260803075156_add_courses_instructors_branches_media`
3. `20260803092402_add_placement_test_authoring_and_review_foundation`
4. `20260803133000_complete_placement_attempt_execution`
5. `20260808124803_add_contact_support_management`
6. `20260815090000_add_public_content_management`

All applied successfully. Historical migration files and `prisma/schema.prisma` have no Phase 18 diff.

## Migration Status

`npm run db:migrate:status` found six migrations and reported `Database schema is up to date!` against the disposable test database. Production remains owner-operated with only `npx prisma migrate deploy`; `prisma migrate dev` and `prisma db push` remain forbidden in production.

## Seed Idempotency

Two consecutive seeds produced identical counts:

| Record                           | Count |
| -------------------------------- | ----: |
| Roles                            |     7 |
| Permissions                      |    34 |
| Role-permission mappings         |   100 |
| Course categories                |     7 |
| Placement skill categories       |     7 |
| Intentionally unpublished branch |     1 |
| Users/courses/instructors        |     0 |
| Blog posts/FAQs/Testimonials     |     0 |

Seed remains manual and creates no user/admin or fake published content.

## Dependency Security

`npm audit` reported `found 0 vulnerabilities`. `npm install` and both clean `npm ci` runs succeeded. Package manifests and lockfile have no Phase 18 diff; dependency changes are `None`.

## Repository Hygiene

The local ignored `docs/.DS_Store` macOS artifact was removed; it was not part of the Git diff. No `.env` secret file, `.next`, coverage, Playwright report/results, screenshot, dump, local database/media directory, browser profile, audit artifact, or log is tracked. `.env.example` remains intentionally tracked. Generated validation artifacts are ignored and removed before handoff. The canonical DOCX is unchanged.

## Secret Scan

No real GitHub token, credential-bearing database URL, API key, private key, OTP secret, Runflare credential, session cookie, or authorization token was found. Pattern hits were limited to redaction/validation tests and blank/development examples; no secret value was printed or copied into this report.

## Absolute Path Scan

No accidental local absolute path exists in application code or current operator documentation. The only hits were the intentional Windows-path rejection fixture in `src/config/env.test.ts` and the historical initial-workspace observation in `docs/repository-audit.md`.

## Debug / TODO Scan

No release TODO, FIXME, HACK, debug route, fixture route, OTP exposure route, auth bypass, or production inspection endpoint was found. Hits were legitimate test mocks, the supported `LOG_LEVEL=debug` enum/development example, form `placeholder` attributes, and historical documentation describing rejected placeholder/fake content. `/design-system` remains intentionally public, contains no sensitive data, and is noindex/robots-excluded.

## Release Smoke Matrix

| Route group | Paths                                                                                                                                                     | Local production result                                                                                                   |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Public      | `/`, `/about`, `/courses`, `/online-courses`, `/in-person-courses`, `/instructors`, `/branches`, `/placement-test`, `/contact`, `/blog`, `/faq`, `/login` | 200 HTML with route-correct titles; no production browser console/page error                                              |
| SEO         | `/robots.txt`, `/sitemap.xml`                                                                                                                             | 200 with loopback build origin; private/API/design-system exclusion and public-only sitemap verified                      |
| Asset       | `/logo.png`                                                                                                                                               | 200 `image/png`, 98,163 bytes, SHA-256 `91b36e93648bd55b6078579a16bffbe087601144454accf9774958e5b9751097`                 |
| Operational | `/api/health`, `/api/health/ready`                                                                                                                        | 200/200 with healthy disposable DB; 200/503 with intentionally unavailable DB                                             |
| Protected   | `/account`, `/admin`                                                                                                                                      | Private `no-store`; raw streamed response carries `NEXT_REDIRECT` 307 intent, and Chromium lands on `/login?returnTo=...` |

Public database-backed data retains the internal 300-second application cache. Private/auth/admin/API responses remain private/no-store.

## SMS Status

Real OTP delivery is not production-operational until approved SMS integration exists. The production provider remains a fail-closed placeholder, so this is a public-launch blocker rather than an internal code-release gate.

## Storage Status

Production media storage remains disabled and fail closed. Existing content/public pages work, but upload/delete and newly managed media are not production-operational until durable object storage is implemented and verified.

## Rate Limiting Status

The bounded 10,000-entry memory limiter is suitable only for one application process/instance. Multiple processes/replicas enforce independent limits; horizontal scaling is not ready without a real shared provider or explicit owner risk acceptance.

## Trusted Proxy Status

`TRUST_PROXY=false` remains required. Runflare forwarding overwrite, immediate upstream, hop count, and original-client-IP behavior remain unverified; no forwarded address is trusted by guesswork.

## Monitoring Status

Internal primitives are ready: structured/redacted stdout logs, request IDs, liveness, readiness, safe environment, and optional version correlation. External monitoring, alerting, retention, and operational review remain owner/platform work; no vendor SDK was added.

## Code Blockers

None.

## Launch Blockers

1. Approved production SMS delivery is not implemented or verified; real OTP login cannot operate.
2. Production database, least-privilege/TLS/pooling values, backup, and owner-approved manual migration are not yet verified.
3. Runflare deployment, final environment, domain, certificate, HTTP-to-HTTPS behavior, liveness/readiness, and production smoke have not been performed.

## High Operational Risks

- Durable media storage is unavailable; uploads remain disabled.
- Horizontal scaling is unsafe with process-local rate limits.
- Runflare proxy behavior and production database backup/restore remain unverified.

## Medium Operational Risks

- External monitoring/alerting/log retention and initial observation window remain unconfigured.
- Purpose-built favicon, touch icon, and social preview assets remain absent; the approved logo is not auto-derived.

## Low Risks

- The sitemap query is intentionally unpaginated at current volume and must be split when published-record growth justifies it.
- CSP retains documented production inline script/style allowances; a nonce architecture remains deferred.
- No manual screen-reader-product or load test was performed.

## Production Handoff Checklist

- [ ] Final Phase 18 Git SHA verified
- [ ] Rollback/previous known-good commit recorded
- [ ] Runflare environment names and values reviewed
- [ ] Build-time and runtime `APP_URL` aligned to the final HTTPS origin
- [ ] Production database/TLS/pooling/least-privilege configuration verified
- [ ] Current usable backup and restore ownership confirmed
- [ ] Six-migration status reviewed against the exact production target
- [ ] Manual `npx prisma migrate deploy` approved and run only if pending
- [ ] Runflare deploy green with unchanged `npm run build` and `npm run start`
- [ ] `/api/health` and `/api/health/ready` green
- [ ] Domain, TLS, and HTTP-to-HTTPS behavior green
- [ ] Public/SEO/asset/private-guard smoke matrix green
- [ ] Production SMS launch decision recorded
- [ ] Durable storage launch decision recorded
- [ ] Single-instance/process-local limiter decision recorded
- [ ] `TRUST_PROXY=false` retained unless separately verified evidence exists
- [ ] Structured logs/monitoring/retention and observation window reviewed

## Phase 18 Validation Results

| Command/check                                  | Result                                                                                                        |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `git status`, branch, log, `git diff --check`  | Clean baseline on `main`; SHA/subject recorded                                                                |
| `npm install`                                  | Passed; Prisma Client generated; no lock drift                                                                |
| `npm audit`                                    | Initial sandbox DNS denial; authorized registry retry passed with 0 vulnerabilities                           |
| `npm run format:check`                         | Passed                                                                                                        |
| `npm run lint`                                 | Passed                                                                                                        |
| `npm run typecheck`                            | Passed                                                                                                        |
| `npm run test`                                 | 37 files / 170 tests passed; coverage recorded                                                                |
| `npm run test:integration`                     | Guard rejected the first ambiguously named DB; compliant disposable DB passed 9 files / 31 tests              |
| `npm run build`                                | Two sandbox-only stalls; unchanged Turbopack command passed outside that process sandbox                      |
| `npm run test:e2e`                             | 307 passed / 17 intentional skips / 0 failures / 0 retries in 3.3m                                            |
| Focused repeat, 3 times, retries 0             | Found two test-only determinism issues; after fixes 45/45 passed in 43.7s                                     |
| `npm run db:format`                            | Passed; schema unchanged                                                                                      |
| `npm run db:validate`                          | Passed                                                                                                        |
| `npm run db:generate`                          | Passed with Prisma 7.9.1                                                                                      |
| `npm run db:migrate:status`                    | Six migrations; schema up to date                                                                             |
| Fresh migration replay                         | Six of six applied successfully from zero                                                                     |
| Seed twice                                     | Passed with identical counts                                                                                  |
| Production-only `NODE_ENV=production npm ci`   | Passed; 211 packages, Prisma generated, 0 vulnerabilities                                                     |
| Production-only build                          | Passed default Turbopack; no DB/provider/test dependency                                                      |
| Flattened-Prisma production install/type/build | Passed; no `tsconfig.build.json` change                                                                       |
| `npm run start`                                | Passed; ready in 117 ms; no migration/seed                                                                    |
| Healthy/unavailable health checks              | 200/200 and 200/503 respectively; generic safe bodies                                                         |
| Production smoke                               | All listed routes/assets/guards behaved as recorded                                                           |
| Production Chromium console/hydration pass     | 0 console errors, 0 page errors; only navigation-cancelled RSC prefetches                                     |
| Secret/path/debug/artifact scans               | No credential or release endpoint; intentional fixtures/history classified; local ignored OS artifact removed |
| `git diff --check`                             | Passed at final handoff                                                                                       |

## Files Created / Modified

- `docs/phase-18-release-candidate.md`: final release evidence and handoff.
- `e2e/account.spec.ts`: wait for streamed route title before Axe scans.
- `e2e/placement-attempt.spec.ts`: worker-isolated placement fixture slug.
- `README.md`: current route/domain status wording.
- `docs/architecture.md`: current authenticated/public/design-system/domain status.
- `docs/testing.md`: current database/auth test capability wording.

No package, lockfile, runtime environment, Next configuration, TypeScript build configuration, Prisma schema, or migration file changed.

## Final Release Recommendation

After the owner reviews and commits this exact Phase 18 diff, the resulting commit is suitable as the final internal code release candidate before production operations. It is not yet suitable for public launch: production SMS, database/backup/manual migration, Runflare environment/deployment, domain/TLS, and live health/smoke evidence remain unresolved outside the repository.

## Suggested Commit

`chore: finalize release candidate`
