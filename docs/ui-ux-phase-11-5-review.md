# Phase 11.5 UI/UX Review

## Scope and sources

This review covers the product surfaces implemented through Phase 11: the public shell and homepage, public catalog and detail routes, placement introduction/attempt/result/history, authentication and account surfaces, contact form, administrative navigation and CRUD/review surfaces, global fallback routes, and `/design-system`.

Sources, in precedence order, were the existing security/privacy/data-integrity rules, WCAG 2.2 AA requirements, master requirements, `docs/sources/lingowhiiz-site-structure.docx`, `docs/product-source-lingowhiiz.md`, the Lingowhiiz design-system documents, and the advisory `nextlevelbuilder/ui-ux-pro-max-skill` reference. No advisory scripts, templates, assets, or branding were installed, executed, or copied.

Official identity remained unchanged: Lingowhiiz, لینگوویز, “Beyond Borders, Beyond Languages”, primary `#0f2a45`, and secondary `#feb30c`. The canonical DOCX was read only and retained at its existing checksum.

## Audit method

The resumed audit re-verified the clean post-Runflare baseline and the five known findings before expanding into shared styles, component primitives, public copy, learner tasks, admin density/statuses, form semantics, RTL direction, responsive breakpoints, touch targets, focus behavior, reduced motion, and existing automated coverage. CSS custom-property consumers were compared against definitions across all repository CSS. Public code was searched for phase, placeholder, temporary, and implementation-oriented wording.

Validation combines static analysis, unit/integration/E2E suites, production build/start checks, route smoke checks, browser inspection at the configured nine widths, 200% zoom checks, and Axe on representative routes. Any unavailable database-dependent validation is recorded as unavailable rather than passed.

## Findings and resolution

| Severity | Count | Resolution                                                                                                                        |
| -------- | ----: | --------------------------------------------------------------------------------------------------------------------------------- |
| Critical |     0 | No critical accessibility, privacy, or task-blocking issue was found.                                                             |
| High     |     2 | Fixed dark-surface homepage CTA visibility and recoverable placement errors replacing the attempt UI.                             |
| Medium   |     5 | Fixed undefined tokens, global fallback actions, stale public copy, contact status semantics, and pending-result alert semantics. |
| Low      |     2 | Removed residual authenticated/admin implementation wording and added missing focused regression assertions.                      |

### Previously known findings

- Undefined design tokens: confirmed and resolved at each consumer. Established semantic tokens are now used; no new aliases hide invalid names.
- White-on-white homepage CTA: confirmed and resolved with explicit transparent background, official foreground, hover color, and dark-surface focus ring.
- Global error/404 actions: confirmed and resolved with shared `Button`/`LinkButton` controls, clear hierarchy, wrapping, and normal touch targets.
- Stale public copy: confirmed and replaced in route configuration, homepage, incomplete source-backed pages, account, placement result, and related admin copy.
- Placement attempt error replacement: confirmed and resolved for recoverable answer-save failures. Fatal route/expiry/completion conditions retain terminal handling.

## Public changes

- Hero actions preserve contrast independently of global anchor styles.
- Route descriptions describe current behavior: published catalog records, authenticated placement history, secure contact submission, and source-backed sections awaiting approved content.
- About, FAQ, and magazine surfaces no longer expose developer/phase language and do not pretend unapproved content exists.
- Global error and not-found views remain concise while providing visible, keyboard-focusable recovery actions.
- Review-pending placement results use explicit warning semantics and production-facing language.
- No fabricated statistics, testimonials, teachers, posts, contacts, social links, or provider data were added.

## Admin and contact changes

- Admin phase-history language was removed from roles and placement-attempt surfaces without changing permissions or data queries.
- Contact status chips use semantic information/success/neutral pairs, visible text, and a current-color border. Undefined size/surface/text/danger tokens and raw success colors were removed.
- Contact field order, labels, preferred-contact explanation, optional course relationship, large message control, privacy warning, and success state were retained after review.
- Private contact data remains confined to permission-protected administration. List phone values remain masked; detail access and workflow authorization are unchanged.

## Placement UX

An answer selection is applied optimistically so the learner does not lose context during a transient failure. A failed request keeps the question, radio selection, progress, timer, and navigation visible; announces one error; states that server persistence is not confirmed; and offers a retry for the same question and option. A successful retry clears the error and confirms persistence. No correct-answer data, scoring rule, expiration rule, submission rule, ownership check, or state transition changed.

Invalid or inaccessible attempts are still handled before the runner is rendered. Expired attempts and completed redirects remain terminal because continuing those states would be misleading or unsafe.

## Component system and design system

No new abstraction was necessary. Existing `Button`, `LinkButton`, alert styling, form controls, and semantic tokens cover the resolved cases. The usage rules in `docs/design-system/components.md` now document dark-surface actions, fallback recovery actions, status chips, and recoverable task errors. Token semantics and official palette values did not change, so the token and color-system documentation remains valid.

## Accessibility, RTL, and responsive behavior

- Persian `lang`/RTL structure, logical CSS properties, skip links, drawer focus containment, Escape handling, focus return, and reduced-motion behavior remain intact.
- Error recovery uses native buttons/links, visible focus, clear headings, and at least 44px medium action targets.
- Placement errors use a single assertive alert plus a separate polite persistence status; radio state and progress remain programmatically available.
- Mixed phone, identifiers, OTP, English slogan, and technical values retain explicit LTR isolation where needed.
- The responsive matrix is 320, 360, 375, 390, 414, 768, 1024, 1280, and 1440 pixels. Complex homepage/public-shell checks include 200% zoom and horizontal-overflow assertions.

## Performance

The change adds no dependency, framework, font, image, remote asset, animation library, or server-to-client conversion. The only added runtime state is two small values in the already-client placement runner. CSS changes reuse existing semantic tokens and compositor-safe behavior.

## Deferred issues

- Final self-hosted Persian typography awaits a licensed font asset.
- About, FAQ, magazine, direct contact channels, verified people/media, and source-requested editorial records await owner-approved content or data.
- Production SMS and object storage remain deferred and unchanged.
- Database-dependent visual states require the documented local test database when it is unavailable during validation.

## Validation outcome

Formatting, ESLint, TypeScript, 103 unit tests, Prisma formatting/validation/generation, `git diff --check`, and the Next.js production build passed. The build used only `APP_URL=http://127.0.0.1:3000`; database, session, SMS, storage, and other runtime-only values were absent, and all public database routes remained request-time dynamic.

The integration command ran, but database-backed suites could not execute without `DATABASE_URL`: four non-database health tests passed and 21 database tests were skipped while their suites reported the explicit missing-variable guards. Prisma migration status was likewise unavailable without a datasource URL. No database was contacted.

The required full E2E command could not get past its readiness probe without runtime configuration. A supplemental no-database matrix against the local app passed the applicable homepage, fallback, brand, RTL, responsive, Axe, keyboard, reduced-motion, zoom, and drawer checks at 320, 360, 375, 390, 414, 768, 1024, 1280, and 1440 pixels. The design-system matrix passed all 36 checks; the static public-shell Axe/overflow matrix passed all nine checks; and mobile drawer focus/Escape/return passed at seven applicable widths with two desktop skips.

The production server started without secrets. Static `/`, `/about`, `/blog`, and `/design-system` returned 200 and the unknown route returned 404. Health endpoints could not initialize without required runtime configuration. Database-backed routes returned the application fallback rather than operational content, as expected with no database configuration.

## Adopted and rejected principles

Adopted: explicit action hierarchy; current-state truthfulness; preserved context during recoverable failures; semantic status pairs; visible focus; native controls; mobile-first reflow; logical RTL layout; real-data-only content; and server components by default.

Rejected: fake content, phase/roadmap language in user-facing copy, raw route-local palettes, undefined token aliases, whole-screen replacement for recoverable failures, hover-only interaction, tiny actions, heavy UI dependencies, decorative animation, and global dynamic rendering changes.

## Phase 12 recommendations

Phase 12 may define the authenticated dashboard hierarchy and mobile account navigation; richer placement-history scanning and result-detail explanation; evidence-based recommended-course boundaries; private contact-history visibility; profile scope; and the authorization/data model for future registered or saved courses. Grades, attendance, and certificates should remain future-policy work until ownership, privacy, evidence, retention, and authorization rules are approved. None of these capabilities is implemented by Phase 11.5.
