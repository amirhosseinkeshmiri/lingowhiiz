# Testing Strategy

## Phase 11.5 UI/UX regression coverage

- `src/features/placement/presentation/attempt-runner.test.tsx` simulates a network save failure and verifies that the question, selected radio, progress, error context, and retry action remain available. It then verifies successful retry without losing the selection.
- `e2e/homepage.spec.ts` verifies both hero actions retain a minimum 44px height and the dark-surface outline action has an explicit visible foreground.
- `e2e/public-shell.spec.ts` verifies the real 404 exposes primary and secondary recovery links with normal touch-target height.
- Existing Axe, RTL, reduced-motion, overflow, mobile drawer, placement journey, contact workflow, and nine-viewport Playwright projects remain complementary to manual review.

The project uses three distinct levels:

- Unit (`npm test`): environment parsing, public error safety, metadata redaction, and request-ID validation. Coverage is collected for foundation configuration and server modules.
- Integration (`npm run test:integration`): health behavior plus real PostgreSQL connectivity, uniqueness, foreign keys, composite joins, and transactions when supplied a guarded disposable test database.
- End-to-end (`npm run test:e2e`): a real browser starts the app and verifies load, Persian `lang`, RTL `dir`, main landmark, health endpoints, readiness, showcase indexing policy, keyboard focus, disabled/loading semantics, reduced motion, 200% zoom usability, automated Axe WCAG checks, and absence of horizontal overflow at 320, 360, 375, 390, 414, 768, 1024, 1280, and 1440 pixels.

Phase 3 additionally verifies every configured public route, real 404 behavior, brand-link naming, desktop/mobile active states, breadcrumbs, footer links, announcement/header/footer layout, mobile focus transfer, Escape close, focus return, inert background content, security headers, and the public shell with Axe at the full viewport matrix.

Playwright starts the development server for isolation. To test the production server manually:

```bash
npm run build
npm run start
curl -i http://127.0.0.1:3000/
curl -i http://127.0.0.1:3000/api/health
curl -i http://127.0.0.1:3000/api/health/ready
```

Testing Library and jsdom validate button activation/disabled/loading behavior, label-description-error association, native checkbox/radio behavior, variants, and alert roles without snapshots. `@axe-core/playwright` is test-only and checks the rendered showcase against WCAG A/AA rules; it does not replace manual keyboard review.

E2E artifacts, coverage, and reports are ignored. Disposable-database integration fixtures and authentication journeys are implemented. CI orchestration, screenshot-based visual regression, manual assistive-technology testing, and load testing remain deferred.

Database integration requires a loopback URL with a distinct `test` database name; the safety guard rejects remote or ambiguous targets:

```bash
DATABASE_URL="postgresql://<local-role>@127.0.0.1:5432/lingowhiz_test" DIRECT_URL="postgresql://<local-role>@127.0.0.1:5432/lingowhiz_test" npm run db:migrate:deploy
DATABASE_URL="postgresql://<local-role>@127.0.0.1:5432/lingowhiz_test" npm run db:seed
DATABASE_URL="postgresql://<local-role>@127.0.0.1:5432/lingowhiz_test" npm run test:integration
```

Never use Runflare or developer data. Readiness tests cover success, unavailable, timeout, and safe responses.

## Phase 13 content coverage

Content unit tests cover slug normalization, publication timestamps, field/order bounds, derived metadata, safe headings/lists/emphasis/links, raw script/HTML escaping, unsafe URL schemes, iframe/object/embed/SVG/event payloads, and role boundaries. `content.integration.test.ts` requires a guarded disposable PostgreSQL database and verifies public draft exclusion, guessed draft slugs, deterministic FAQ/testimonial ordering, and unique slug enforcement. `e2e/content.spec.ts` requires the same disposable database plus seeded RBAC reference rows; it covers the published Blog/FAQ/homepage testimonial surfaces, native keyboard disclosure, draft 404, Axe, overflow, authorized content-editor editing, and student denial at all configured viewports. A skipped or infrastructure-blocked database suite is not counted as passed.

## Phase 14 security coverage

Phase 14 unit tests verify production/development header policy, strict same-origin enforcement, safe action-error mapping, rate-limit cardinality bounds, strict proxy-address parsing, unsafe return-path rejection, control-prefixed CSV formula neutralization, stored-content URL/HTML safety, log redaction families, production environment fail-closed rules, and local media-key traversal rejection. Browser tests verify representative public/authenticated/admin/API headers, private no-store policy, and rejection of missing/forged origins before public contact persistence. The complete integration and E2E suites remain required against a guarded disposable loopback PostgreSQL database; no skipped database suite may be reported as passed.

## Phase 15 performance, SEO, and accessibility coverage

Phase 15 unit tests cover absolute route metadata, social fields, paginated/filter canonical and indexing rules, and the generated robots policy. Integration coverage verifies that draft Blog records stay out of the sitemap. Existing public browser journeys additionally assert route-correct canonical/social metadata, login `noindex`, robots exclusions, placement sitemap inclusion, evidence-backed JSON-LD, truthful breadcrumbs, and noninteractive disabled pagination. Responsive, keyboard, focus, Axe, 200% zoom, RTL, reduced-motion, and overflow tests remain distributed across the relevant domain journeys; viewport-independent metadata assertions run once rather than multiplying identical work across every viewport.

Brand-alignment tests assert official English/Persian names, metadata, accessible brand links, announcement/footer rendering, and absence of obsolete visible spellings. The existing 320–1440px Playwright matrix validates that the longer brand fits without reducing type size, including RTL, mobile navigation, reduced motion, 200% zoom, and overflow checks. DOCX integrity is verified separately by SHA-256, Word metadata, structural extraction, and rendering every page.

Phase 5 and production-SMS unit tests cover Iranian/Persian/Arabic number normalization, OTP/session cryptography, safe return paths, cookie policy, provider selection, MeliPayamak phone/request/endpoint/response/timeout behavior, environment fail-closed behavior, errors, and recursive redaction. Database integration injects an in-process provider-generated ten-digit OTP and verifies exact HMAC-only challenge/session persistence, committed failed attempts, expiry/attempt limits, one-time consumption, student-role assignment, invalid-provider challenge invalidation, and safe delivery/audit data. Real SMS and production databases are forbidden.

Phase 6 unit tests cover registry/seed synchronization, explicit role matrices, permission predicates, navigation filtering, route matching, phone masking, and bootstrap safeguards. Integration tests resolve changing and merged role assignments, verify bounded/redacted admin queries, and exercise idempotent audited bootstrap. Browser fixtures create only disposable test identities/sessions and verify student denial, API 403, limited navigation, hidden-route protection, role-removal invalidation, full super-admin navigation, drawer focus, logout, zoom, RTL, and Axe across the viewport matrix.

Phase 7 unit tests validate unique section identifiers, official brand/slogan use, real route ownership, and absence of placeholder links or example numerical claims. Browser tests cover the server-rendered RTL homepage, one H1, conversion links, corporate scope, metadata, conservative JSON-LD, internal-link responses, reduced motion, 200% zoom, overflow, and Axe across 320–1440px.

Phase 8 unit tests cover catalog parsing/publication rules, safe filenames, MIME/magic/size/dimension policy, alt text, seed reference data, and the 32-permission registry. Integration tests cover draft/publish/archive visibility, category and instructor relationships, one-lead-instructor integrity, branch draft behavior, and referenced-media deletion. Browser fixtures create isolated published and draft records, verify real filtering/details and draft 404 behavior, and run Axe/overflow checks across the existing 320–1440px matrix. Storage tests never call an external provider.

Phase 9 unit tests cover four-option enforcement, positive scores, continuous thresholds, and learner DTO secrecy. Disposable-PostgreSQL integration tests cover publication numbering, old-version stability, compound question/option integrity, user isolation, and one-correct-option database enforcement. Playwright covers protected authoring/review routes, responsive empty states, and Axe.

Phase 10 adds transition, expiration, strict-payload, ordering, scoring, skill-count, and threshold unit tests. Disposable integration coverage exercises concurrent start/resume, stable delivery, ownership, atomic scoring, and duplicate submission. Browser fixtures cover the private learner journey and populated review without production data.

## Phase 11 contact verification

Phase 11 unit coverage validates contact normalization/limits, source paths, every allowed/forbidden lifecycle pair, timestamp behavior, HMAC dedup/rate keys, masking, filters, and CSV injection neutralization. Disposable integration coverage verifies guest/authenticated persistence, canonical phone/user/course/UTM behavior, duplicate suppression, draft rejection, rate limiting, workflow/history/assignment/notes/filtering, and redacted audits. Playwright creates unique disposable submissions/users/courses and exercises public validation/success, honeypot, duplicate and cross-origin behavior, student denial, support workflow, export denial/elevation, CSV safety, Axe, RTL, and overflow across the nine configured viewports.

## Phase 12 learner-account verification

Phase 12 unit coverage validates page bounds, localized persisted-state labels, resume eligibility including expiry, and strict normalization/limits for the sole editable profile field. Disposable integration coverage verifies account identity selection, newest-first bounded contact pagination, out-of-range page handling, contact owner isolation, learner detail allowlisting, and cross-user placement-result denial. Playwright creates isolated owners, foreign users, sessions, contacts, and an internal note; it verifies private navigation, empty placement state, own-contact visibility, foreign-contact denial, internal-note exclusion, profile identity behavior, Axe, and no horizontal overflow across the existing nine viewport projects. Existing authentication E2E coverage verifies unauthenticated and post-logout redirects; expired/revoked sessions use the same guard.

## Phase 16 release verification

The complete release gate passed 168 unit tests in 37 files, 31 integration tests in 9 files against a fresh disposable PostgreSQL database, and 307 browser tests with 17 intentional applicability skips and no unexpected failure. The browser matrix remains 320, 360, 375, 390, 414, 768, 1024, 1280, and 1440px. Focused brand checks verify the canonical path, linked-image accessible name, loaded intrinsic image, stable 68px header box, exact static response, admin/mobile presentation, design-system light/dark use, and absolute structured-data URLs. See `docs/phase-16-release-verification.md` for the domain map and full evidence.
