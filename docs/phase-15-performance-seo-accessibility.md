# Phase 15 performance, SEO, and accessibility review

## Scope and method

This review covers the application implemented through Phase 14. Measurements used a local production build, disposable loopback PostgreSQL databases, `curl`, Playwright/Chromium DOM and console inspection, bundle manifests, and the existing automated suites. No production service was contacted. Lighthouse was not installed in the workspace and no supported Chrome executable was available to its CLI, so no Lighthouse or numeric Core Web Vitals scores are claimed.

## Performance baseline and final evidence

Times are seconds for the first and immediate repeated request to a local production server. Bytes are transferred HTML. Single-request timings are noisy and are diagnostic, not a load-test result.

| Route                            | Baseline cold/warm | Final cold/warm | Baseline/final bytes |
| -------------------------------- | -----------------: | --------------: | -------------------: |
| `/`                              |      0.115 / 0.009 |   0.211 / 0.055 |      65,515 / 65,515 |
| `/about`                         |      0.006 / 0.002 |   0.006 / 0.002 |      19,698 / 19,841 |
| `/faq`                           |      0.007 / 0.005 |   0.022 / 0.005 |      21,524 / 22,553 |
| `/blog`                          |      0.010 / 0.005 |   0.046 / 0.010 |      23,110 / 24,154 |
| representative blog detail       |      0.172 / 0.005 |   0.019 / 0.005 |      23,079 / 25,339 |
| `/courses`                       |      0.010 / 0.005 |   0.043 / 0.006 |      24,445 / 25,535 |
| representative course detail     |      0.065 / 0.020 |   0.020 / 0.004 |      25,418 / 27,139 |
| `/instructors`                   |      0.006 / 0.004 |   0.026 / 0.004 |      22,180 / 22,369 |
| representative instructor detail |      0.045 / 0.005 |   0.015 / 0.004 |      23,425 / 25,800 |
| `/placement-test`                |      0.006 / 0.004 |   0.016 / 0.004 |      21,252 / 21,423 |
| `/contact`                       |      0.020 / 0.015 |   0.196 / 0.022 |      27,878 / 28,840 |
| `/account`                       |      0.007 / 0.013 |   0.008 / 0.004 |      19,290 / 19,290 |
| `/admin`                         |      0.006 / 0.003 |   0.005 / 0.003 |      10,451 / 10,451 |

The modest public HTML increases are the intentional canonical/social metadata and truthful JSON-LD. The exact homepage external script set and compressed size were unchanged at 184,752 bytes. No client component, third-party script, font, animation runtime, or production dependency was added. The system font stack avoids a font download. Published images retain intrinsic dimensions; branch cards now also declare responsive `sizes`.

The default Next.js 16 Turbopack build remained `next build`. The baseline local build completed in 10.37 seconds (compile 3.6 seconds, TypeScript 4.2 seconds); the measured final build completed in 7.43 seconds (compile 2.6 seconds, TypeScript 1.99 seconds). This variance is not presented as a durable speedup.

## Rendering, queries, and cache policy

Static/light routes remain static where their implementation permits. Database-backed catalog, instructor, Blog, FAQ, branch, and placement landing routes remain request-rendered so compilation does not require a database. Their published data functions retain the shared 300-second Next data cache. Invalidation continues through the existing public cache tags/keys and revalidation behavior. Contact remains uncached because its course defaults can be session-aware; account and admin data remain private and uncached. Response headers were inspected to confirm that private routes are not publicly cacheable.

Public lists are bounded: catalog and instructor pages use 12 records, Blog uses 9, homepage testimonials at most 12, homepage articles at most 6, and learner placement history 20. Related catalog expertise is bounded to 4. Prisma includes/joins issue bounded domain queries rather than per-row presentation queries; no presentation-layer N+1 was found. Page count queries are paired with page reads by design. Metadata and page rendering use the same cached detail functions, avoiding duplicate uncached detail reads. The sitemap query is intentionally unpaginated at the current small scale; split sitemaps are deferred until volume evidence justifies them.

## SEO changes

A shared server-only metadata helper now gives each important public page a route-correct title, description, absolute canonical, Open Graph URL/title/description, and Twitter card. Filter/search combinations are `noindex,follow` with a stable base canonical; valid page-only pagination has its own canonical. Login is `noindex,nofollow,noarchive,nosnippet`.

`robots.txt` is generated from the validated public origin. It disallows account, admin, API, design-system, and private placement-attempt/result surfaces and advertises the sitemap. The sitemap now includes the public placement-test landing and continues to include published-only dynamic resources; drafts, private, admin, auth, and design-system routes remain excluded.

JSON-LD is emitted with `<` escaped before insertion. Course pages retain `Course`; Blog details add `BlogPosting`; FAQ adds `FAQPage`; instructor details add `Person`; and truthful linked page trails add `BreadcrumbList`. Only fields already published by the application are represented. No fabricated rating, review, address, organization contact, or course-offer fact was added.

## Accessibility review

Production Chromium inspection found one main landmark and one H1 on representative pages, no horizontal overflow, no unnamed tested image/button, and no console or hydration warning. Breadcrumbs remain labelled navigation with an ordered list. Disabled/ellipsis pagination entries are now noninteractive text instead of focusable links that do nothing. Native FAQ disclosure, native form controls, explicit labels/descriptions/errors, status/alert announcements, autocomplete/input modes, 44px control targets, visible focus, reduced motion, RTL layout, and mixed-direction isolation remain covered by the existing implementation and tests.

Playwright/Axe covers the existing public, content, catalog, contact, placement, account, authentication, and administration journeys across the configured 320–1440px projects. Metadata semantics are asserted once at 1280px because they are viewport-independent; responsive behavior, Axe, zoom, and overflow remain exercised at their relevant viewport matrix. Automated DOM/role/Axe inspection was used; NVDA, VoiceOver, and a numeric contrast analyzer were not run, so manual assistive-technology and calibrated visual review remain release tasks.

Placement retains its native radio group, labelled question/choices, explicit progress, timer/status text, persisted selection, error context, and retry path. Scoring, ownership, expiry, and answer-disclosure rules are unchanged.

## Findings and accepted risks

- Performance: no critical or high finding; one medium (responsive branch image candidate selection, fixed); one low (unbounded future sitemap growth, deferred); four informational observations (timing variance, unchanged JS, system fonts, existing five-minute public cache).
- SEO: one high (indexable login, fixed); three medium (route-inaccurate inherited social metadata, missing robots policy, filtered canonical/indexing ambiguity, fixed); two low (placement sitemap omission and incomplete evidence-backed structured data, fixed); one informational (split sitemap threshold deferred).
- Accessibility: no critical/high finding; one medium (inactive pagination exposed as actionable links, fixed); one low (branch responsive image hint, fixed); four informational observations (semantic landmarks, focus/keyboard behavior, RTL/reflow, automated Axe coverage).

The known media-storage NFT warning was not observed to produce a measurable Phase 15 regression. Production SMS and object storage remain deferred and fail closed. CSP, origin checks, authentication, RBAC, ownership, session/cookie policy, private caching, rate limits, logging/redaction, and other Phase 14 controls were not weakened.

## Release follow-up

Phase 16 should run Lighthouse in an environment with a supported Chrome binary, capture lab LCP/CLS and field data when traffic exists, perform manual VoiceOver/NVDA and contrast review, repeat the full E2E matrix on stable CI resources, and set a measured threshold for sitemap splitting. It should not introduce speculative caching or truncate published resources.
