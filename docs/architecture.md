# Application Architecture

## Context and decision

Lingowhiiz starts as a single modular Next.js App Router application. This modular monolith keeps deployment and transactions simple while preserving domain boundaries for later extraction. Server Components are the default; Client Components require an actual browser interaction. Route handlers define HTTP boundaries, and domain logic must remain independent of React and vendors.

Business domains live in `src/features/<domain>` as introduced. Phase 5 adds `src/features/auth` with application, domain, infrastructure, and presentation boundaries. Authentication is project-owned; no authentication framework, JWT, client auth store, SMS SDK, or Redis dependency was added. Shared platform code remains limited to configuration, errors, health, logging, security, and database access.

## Boundaries

- `src/app`: routing, layouts, and HTTP presentation only.
- `src/features`: future domain-owned presentation, application, domain, and data-access code.
- `src/config`: validated configuration and no client-secret exposure.
- `src/server`: server-only cross-cutting infrastructure.
- `src/i18n`: locale-independent content contracts and catalogs.
- `src/styles`: primitive and semantic tokens plus shared primitive styling.
- `src/components/ui`: project-owned, domain-neutral primitives. Components remain server-compatible unless interactive state genuinely requires a Client Component.

External SMS, storage, analytics, error reporting, and rate limiting will be accessed through replaceable interfaces when their owning phase begins. No vendor adapter is selected in Phase 1.

Database runtime uses `DATABASE_URL`; owner-operated Prisma administration prefers `DIRECT_URL`. Readiness performs a bounded read-only database check while liveness remains independent. Migrations and seeds are explicit commands and never execute during build or start.

## Alternatives

- Microservices were rejected because current scale does not justify distributed operations.
- Separate frontend and API deployments were deferred until another client or scaling boundary requires them.
- A heavy internationalization library was deferred; two small typed catalogs establish the boundary without runtime weight.

## Consequences and migration path

One application and lockfile simplify local and Runflare deployment. Domain boundaries require discipline during later phases. A domain can be extracted behind its application interface if independent scaling or ownership becomes necessary.

## Localization and rendering

Persian is the default locale. The root document declares `lang="fa"` and `dir="rtl"`; logical CSS properties avoid directional patches. Public content will prefer server rendering. Authenticated content will be dynamic and private when introduced.

## Design-system boundary

Tokens form three layers: centralized primitive references, semantic aliases consumed by reusable components, and rare component selectors in `ui.css`. The `/design-system` route is an internal, non-indexed server-rendered reference and contains no operational data. It may remain temporarily deployed in Phase 2; protection or production removal is deferred until an authorization or deployment policy exists.

No headless UI, CSS-in-JS, icon library, motion runtime, or form library was added. Native controls cover the Phase 2 accessibility needs with less client JavaScript.

## Public route and shell strategy

`src/app/(public)` owns the shared announcement/header/main/footer layout without changing public URLs. `/` is the future homepage and remains a technical placeholder. `/about`, `/courses`, `/online-courses`, `/in-person-courses`, `/instructors`, `/placement-test`, `/branches`, `/contact`, `/faq`, `/blog`, and `/login` are stable, indexed route contracts with neutral placeholder content; later phases replace content in place. Future locale prefixes can wrap the same typed route registry without changing presentation components.

`src/config/public-site.ts` is the single source for route strings, Persian navigation labels, announcement content, footer groups, and brand summary. The server-rendered layout composes server Announcement, Header, Brand, Breadcrumb, and Footer components. Only `Navigation` is a Client Component because pathname state, focus management, Escape handling, inert background, and scroll locking require the browser.

The header is sticky with CSS and never hides; no scroll listener or layout jump exists. Desktop navigation is flat. Mobile navigation is a purpose-built RTL modal drawer with focus containment and return. Active matching treats `/` exactly and nested routes intentionally. Breadcrumbs use an ordered list and omit the homepage. No database, CMS, or localization runtime is involved.

## Canonical information architecture

`docs/sources/lingowhiiz-site-structure.docx` is canonical for public structure, subject to safety and approved phases.

| Route/surface                                                                | Status                                        | Placement                                                 |
| ---------------------------------------------------------------------------- | --------------------------------------------- | --------------------------------------------------------- |
| `/`, `/about`                                                                | Implemented shell                             | Final content Phase 7; managed sections Phase 13          |
| `/courses`, `/online-courses`, `/in-person-courses`                          | Implemented shell                             | Phase 8                                                   |
| Kids, Teens, Adults, Business, IELTS, Private, Online category/detail routes | Planned                                       | Phase 8; URL convention requires catalog decision         |
| `/instructors`                                                               | Implemented shell                             | Teacher profiles Phase 8                                  |
| `/placement-test`                                                            | Implemented shell                             | Authoring Phase 9; experience/results Phase 10            |
| Speaking booking, writing test, result                                       | Planned                                       | Phase 10 sub-surfaces; URL/product decision required      |
| `/branches`                                                                  | Implemented shell; absent from source sitemap | Phase 8; retained from approved roadmap                   |
| `/contact`                                                                   | Implemented shell                             | Phase 11                                                  |
| `/blog`, `/faq`                                                              | Implemented shell                             | Phase 13                                                  |
| `/resources`, `/events`                                                      | Planned                                       | Phase 13                                                  |
| Legal pages                                                                  | Planned                                       | Phase 13 drafting; Phase 15 release review                |
| `/login`                                                                     | Implemented shell; absent from sitemap        | Phase 5 entry; source requires registration/portal access |
| Student portal                                                               | Future                                        | Phase 12                                                  |
| Teacher portal, classroom, payment                                           | Post-MVP/dedicated later phase                | Product/security/storage decisions required               |
| Newsletter, chat, Instagram                                                  | Future/product decision                       | Phase 13 or later after privacy/provider review           |

No route is added during source alignment. The source supplements the roadmap without changing phase order.
