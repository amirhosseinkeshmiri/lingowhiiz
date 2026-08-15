# UI/UX Requirements Audit

## Source status

No separate UI/UX reference exists in the repository or the supplied Phase 2 attachment. This audit therefore translates the supplied product requirements into project-specific rules and explicitly avoids presenting them as findings from a missing artifact. The absence limits visual-source comparison but does not block structural design-system work.

## Adopted principles

- Design mobile-first from 320px upward; use logical CSS properties and document-level `lang="fa" dir="rtl"`.
- Give each page one clear primary action, with secondary actions visually quieter.
- Use semantic HTML, visible focus, minimum 44px touch targets, useful labels, inline errors, and status text that does not rely on color.
- Keep Persian copy readable through generous line height, conservative line length, and a restrained type scale.
- Treat loading, empty, error, retry, and success states as part of every asynchronous feature.
- Keep placement testing calm: explicit progress, persistent answers, confirmation before final submission, and recovery after refresh/network loss.
- Make admin information dense but scannable, using server-side tables on wide screens and accessible record cards on narrow screens.
- Use motion for hierarchy and feedback with opacity/transform, short durations, and full reduced-motion support.
- Use a 4px spacing rhythm, fluid type only where hierarchy benefits, and a restrained elevation/radius system.
- Prefer native form controls and explicit labels over visually novel interactions.

## Adapted principles

- Familiar education-site sections are included only when they answer a user question or support conversion; the homepage is not a checklist of decorative bands.
- Desktop data tables adapt to mobile cards or disclosure rows rather than shrinking into unreadable grids.
- RTL is structural, while mixed identifiers, phone numbers, prices, and technical values use intentional bidirectional isolation.
- A placement result leads to an explanation and next step, not merely a score.
- Trust signals must be sourced from real data; until then, the interface uses factual capability statements instead of fabricated counters.

## Rejected principles

- Autoplay media, scroll hijacking, persistent decorative animation, excessive parallax, and interactions that require hover.
- Placeholder-only form labels, low-contrast “premium” palettes, tiny captions, and disabled-looking secondary text.
- Generic dashboard vanity metrics, fake controls, fake filters, and unfinished CRUD surfaces.
- Desktop-first layouts subsequently compressed for mobile.
- Vendor-specific UI or copyrighted competitor copy/assets.
- Tiny text, low-contrast borders, color-only status, fixed desktop widths, and ornamental motion.

## Project interpretation

Public pages should feel editorial and reassuring; task flows should be direct; authenticated areas should emphasize continuity and ownership; administration should favor safe operational clarity. Shared tokens and primitives will enforce consistency, while domain components may vary density. Persian strings live outside components and route identifiers remain stable and locale-ready.

The Phase 2 showcase uses realistic but neutral Persian copy and deliberately performs no business action. Technical values alone receive isolated LTR direction. Responsive containers use logical inline padding and never impose a fixed page width on primitives.

## Accessibility implications

WCAG 2.2 AA is the release target. Phase 2 must document color contrast and interaction states. Keyboard behavior, focus order, announcements, dialog semantics, test navigation, error association, zoom/reflow, and reduced motion need automated checks plus manual review. Native elements are preferred over ARIA reconstructions.

Phase 2 implements minimum 44px primary control heights, visible focus rings, label/error association, semantic status roles, text alongside status colors, native checkbox/radio keyboard behavior, reduced motion, and automated Axe checks. Automated checks remain supplementary to keyboard and zoom review.

## Performance implications

Server components are the default. Client JavaScript is reserved for real interaction. Fonts are self-hosted only with a verified license and optimized subsets; otherwise a safe system stack is used. Images need explicit dimensions and responsive sizes. Motion stays compositor-friendly, and third-party scripts are optional, consent-aware, and deferred.

The system adds no client-side styling, font, icon, form, or motion runtime. CSS transitions use color, opacity, and transform. The only Phase 2 dependency is test-only Axe integration and is excluded from the production bundle.

## Phase 3 public-shell interpretation

The flat desktop navigation prioritizes courses, instructors, branches, magazine, and contact while placement and sign-in remain distinct actions. The header stays visible without scroll choreography. On smaller screens an RTL modal drawer provides a predictable close action, focus containment, Escape handling, and safe-area padding. Announcement content is factual, static, non-rotating, and centrally configurable. Breadcrumbs wrap naturally, and footer groups contain only real internal routes—unknown contact and social details are omitted.

The official navy establishes trust and extended-reading calm; yellow is reserved for secondary actions, active markers, and focus on dark surfaces with dark foreground text. The text brand slot avoids inventing an absent logo. Placeholder routes state their incomplete status rather than simulating product capability.

## Canonical source alignment

The canonical Word source now defines the future homepage hierarchy, About narrative, course/service taxonomy, placement surfaces, resources, events, teacher fields, contact channels, portals, legal pages, and sitemap. These are content and IA requirements, not permission to add fake controls or pages. Its examples of statistics, teachers, contacts, media, and social content remain withheld until verified. The longer official names—Lingowhiiz and لینگوویز—must wrap at accessible type sizes without horizontal overflow.

## Phase 7 homepage implementation

The homepage uses a Persian-first conversion hierarchy, restrained navy/yellow surfaces, fluid grids, and a CSS-only language motif because approved production media is unavailable. Numeric social proof, testimonials, people cards, article cards, video controls, and social feeds are omitted rather than simulated. The existing header/footer remain the navigation frame, and the homepage adds no client runtime.

## Phase 13 public content composition

The Magazine placeholder is replaced by a server-rendered published-only grid with category chips, truthful empty state, and bounded pagination. Article detail uses a comfortable reading measure, Persian line height, breadcrumb, semantic article heading hierarchy, logical spacing, and no content client JavaScript. FAQ uses native keyboard-operable disclosure with a 52px minimum summary target and visible focus. Published testimonials use `blockquote`/`cite`, no ratings or carousel, and the homepage section is absent when empty. Admin content lists/editors reuse the Phase 11.5 card, status, field, sticky-action, loading, error, and responsive navigation language.

## Phase 11.5 product-wide refinement

The implementation was re-audited after the Runflare compatibility work, using the canonical product source, official brand decisions, this audit, the design-system documents, and the implemented public, learner, and administrative routes. Security, privacy, data integrity, and accessibility remained higher precedence than visual preference.

The pass resolved nine findings: two high, five medium, and two low. No critical issue was found. The high-severity findings were an outline hero action whose inherited link color could become invisible on a dark surface and a recoverable placement-answer save failure that replaced the complete attempt interface. Medium findings covered undefined token references, legacy global fallback actions, developer-oriented public copy, contact-status styling outside the semantic palette, and incomplete pending-result alert semantics. Low findings covered residual authenticated/admin implementation wording and missing focused regression assertions.

Undefined aliases were not added; consumers now use established semantic names. Global error and not-found routes retain a restrained system-state layout while using normal shared action sizes. Contact status chips combine explicit text with semantic foreground, background, and boundary colors. No framework, icon set, animation library, remote asset, font, or client runtime was added.

Recoverable placement save failures now preserve the current question, optimistic selection, progress, navigation context, and a retry action. Status text explicitly distinguishes a local selection from a server-confirmed save. Invalid/inaccessible attempts, completed redirects, and expired attempts remain terminal. Scoring, answer disclosure, expiration, submission, and state-machine rules are unchanged.

Public phase/roadmap language was replaced with truthful production-facing descriptions. Surfaces without approved content state that limitation without presenting unavailable capabilities as active. Missing verified contacts, teachers, editorial records, and other source data remain intentionally absent.

## Phase 12 learner-account interpretation

The learner dashboard uses a calm content hierarchy rather than admin metrics or generic SaaS cards. A compact mobile tab row becomes a restrained desktop sidebar, while the overview limits itself to real account identity, the latest placement state, result-derived published recommendations, and recent owned contacts. Histories remain readable card lists on narrow screens, every state has Persian text, and empty states lead only to implemented actions.

The account composition preserves the Phase 11.5 token, contrast, focus, action-size, error, RTL, reduced-motion, and responsive rules. It adds no decorative gradients, charts, fake analytics, gamification, remote assets, or unsupported student features. Private failure states do not expose technical details, and independent overview widgets can fail without erasing the rest of the account context.

## Phase 15 accessibility and performance verification

The release hardening pass preserves Server Components as the default and adds no client runtime, third-party script, font, or UI dependency. Public metadata and JSON-LD are server rendered. Published dynamic data retains bounded queries and the existing five-minute data cache; private and session-aware data remains uncached. Branch imagery now supplies a responsive source-size hint.

Inactive and ellipsis pagination states are rendered as noninteractive text instead of links with no destination. The existing semantic landmarks, one-page-heading hierarchy, native FAQ disclosure and form controls, visible focus, 44px targets, status/error announcements, reduced motion, RTL/bidi handling, and 320–1440px reflow remain the baseline. Production Chromium inspection found no representative overflow, console error, hydration warning, or unnamed tested control. Automated evidence does not replace a Phase 16 manual screen-reader, contrast, and supported Lighthouse pass.

## Phase 16 approved-logo interpretation

The owner-supplied 500 by 500 transparent PNG replaces the temporary text treatment without changing navigation architecture. The visible mark occupies only part of its canvas, so 68px public-header and 72px admin display boxes preserve readability while keeping the measured public header at 73px. The image is not cropped, redrawn, recolored, or converted; actual light and navy behavior is shown in `/design-system`. A single named link owns the accessible brand announcement while repeated linked images have empty alt text. Stable dimensions, selective eager loading above the fold, lazy secondary copies, and one canonical path avoid CLS, indiscriminate preload, and duplicate assets. Automated Axe/DOM/keyboard verification passed; manual screen-reader testing and numeric Lighthouse scoring remain unclaimed.
