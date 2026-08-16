# Application Architecture

## Context and decision

Lingowhiiz starts as a single modular Next.js App Router application. This modular monolith keeps deployment and transactions simple while preserving domain boundaries for later extraction. Server Components are the default; Client Components require an actual browser interaction. Route handlers define HTTP boundaries, and domain logic must remain independent of React and vendors.

Business domains live in `src/features/<domain>` as introduced. Phase 5 adds `auth`; Phase 6 adds `authorization`; Phase 7 adds a typed static `homepage` content boundary. Authentication and authorization are project-owned; no framework, JWT, client authority store, ACL package, admin template, chart library, SMS SDK, or Redis dependency was added.

## Boundaries

- `src/app`: routing, layouts, and HTTP presentation only.
- `src/features`: domain-owned presentation, application, domain, and data-access code.
- `src/config`: validated configuration and no client-secret exposure.
- `src/server`: server-only cross-cutting infrastructure.
- `src/i18n`: locale-independent content contracts and catalogs.
- `src/styles`: primitive and semantic tokens plus shared primitive styling.
- `src/components/ui`: project-owned, domain-neutral primitives. Components remain server-compatible unless interactive state genuinely requires a Client Component.

External SMS, storage, analytics, error reporting, and shared rate limiting remain behind replaceable boundaries. Production OTP SMS uses the approved MeliPayamak JSON adapter; durable storage remains unselected and fails closed. MeliPayamak generates/delivers only the code, while the auth application service retains challenge HMAC, replay, session, and authorization ownership.

Database runtime uses `DATABASE_URL`; owner-operated Prisma administration prefers `DIRECT_URL`. Readiness performs a bounded read-only database check while liveness remains independent. Migrations and seeds are explicit commands and never execute during build or start.

## Alternatives

- Microservices were rejected because current scale does not justify distributed operations.
- Separate frontend and API deployments were deferred until another client or scaling boundary requires them.
- A heavy internationalization library was deferred; two small typed catalogs establish the boundary without runtime weight.

## Consequences and migration path

One application and lockfile simplify local and Runflare deployment. Domain boundaries require discipline during later phases. A domain can be extracted behind its application interface if independent scaling or ownership becomes necessary.

## Localization and rendering

Persian is the default locale. The root document declares `lang="fa"` and `dir="rtl"`; logical CSS properties avoid directional patches. Public content prefers server rendering. Authenticated account and admin content is dynamic, private, noindex, and excluded from shared caches.

## Design-system boundary

Tokens form three layers: centralized primitive references, semantic aliases consumed by reusable components, and rare component selectors in `ui.css`. The `/design-system` route is an intentionally public, non-indexed server-rendered reference with no operational or sensitive data; robots excludes it from crawling.

No headless UI, CSS-in-JS, icon library, motion runtime, or form library was added. Native controls cover the Phase 2 accessibility needs with less client JavaScript.

## Public route and shell strategy

`src/app/(public)` owns the shared announcement/header/main/footer layout without changing public URLs. `/` is the server-rendered homepage; implemented catalog, placement, contact, Blog, FAQ, authentication, and account routes retain their domain boundaries. Static homepage content is typed outside JSX, while published Blog/testimonial sections use bounded database queries and the shared public-data cache. No CMS, page builder, third-party media, or homepage Client Component is used.

`src/config/public-site.ts` is the single source for route strings, Persian navigation labels, announcement content, footer groups, and brand summary. The server-rendered layout composes server Announcement, Header, Brand, Breadcrumb, and Footer components. Only `Navigation` is a Client Component because pathname state, focus management, Escape handling, inert background, and scroll locking require the browser.

The header is sticky with CSS and never hides; no scroll listener or layout jump exists. Desktop navigation is flat. Mobile navigation is a purpose-built RTL modal drawer with focus containment and return. Active matching treats `/` exactly and nested routes intentionally. Breadcrumbs use an ordered list and omit the homepage. No database, CMS, or localization runtime is involved.

## Canonical information architecture

`docs/sources/lingowhiiz-site-structure.docx` is canonical for public structure, subject to safety and approved phases.

| Route/surface                                                                | Status                                                  | Placement                                                 |
| ---------------------------------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------- |
| `/`, `/about`                                                                | Implemented                                             | Static foundation Phase 7; managed sections Phase 13      |
| `/courses`, `/online-courses`, `/in-person-courses`                          | Implemented managed catalog                             | Phase 8                                                   |
| Kids, Teens, Adults, Business, IELTS, Private, Online category/detail routes | Planned                                                 | Phase 8; URL convention requires catalog decision         |
| `/instructors`                                                               | Implemented managed profiles                            | Teacher profiles Phase 8                                  |
| `/placement-test`                                                            | Implemented authoring, attempts, and results            | Authoring Phase 9; experience/results Phase 10            |
| Speaking booking, writing test, result                                       | Planned                                                 | Phase 10 sub-surfaces; URL/product decision required      |
| `/branches`                                                                  | Implemented managed listing; absent from source sitemap | Phase 8; retained from approved roadmap                   |
| `/contact`                                                                   | Implemented submission and support workflow             | Phase 11                                                  |
| `/blog`, `/faq`                                                              | Implemented managed public content                      | Phase 13                                                  |
| `/resources`, `/events`                                                      | Planned                                                 | Phase 13                                                  |
| Legal pages                                                                  | Planned                                                 | Phase 13 drafting; Phase 15 release review                |
| `/login`                                                                     | Implemented OTP entry; absent from sitemap              | Phase 5 entry; source requires registration/portal access |
| `/account`                                                                   | Implemented private learner account                     | Phase 12                                                  |
| Teacher portal, classroom, payment                                           | Post-MVP/dedicated later phase                          | Product/security/storage decisions required               |
| Newsletter, chat, Instagram                                                  | Future/product decision                                 | Phase 13 or later after privacy/provider review           |

No route is added during source alignment. The source supplements the roadmap without changing phase order.

## Phase 8 catalog architecture

The `catalog` feature owns normalized categories, courses and child records, instructors and credentials, assignments, structured schedules, and branches. Server Components query only published records for public routes; protected Server Actions validate input, re-check permissions and same-origin requests, write transactions and safe audit events, then invalidate affected paths. Admin lists use bounded search/filter/pagination and editors use project UI primitives.

The `media` feature separates metadata and references in PostgreSQL from image bytes. A storage interface has an isolated local-development adapter and a disabled production adapter. Public bytes are served only when a ready asset is referenced by published content; otherwise the route requires `media.view`. No remote URL import, executable HTML, binary database storage, or vendor SDK exists.

## Phase 9 placement architecture

The `placement` feature separates editable definitions from immutable publication snapshots. Learner-safe DTOs are explicit allowlists; administrative attempt review uses a separately authorized private query shape. Phase 10 execution consumes published version IDs rather than mutable draft rows.

## Phase 10 placement execution

Private handlers and server-rendered learner pages call one placement application service. It owns eligibility, advisory locking, immutable-version selection, stored ordering, expiration, answer membership, and atomic scoring. Client code receives allowlisted DTOs and controls presentation only.

## Phase 11 contact boundary

Phase 11 adds the bounded `src/features/contact` domain. A public JSON boundary validates guest/authenticated submissions and delegates to a transactionally deduplicated persistence service. Domain modules own normalization, lifecycle transitions, privacy masking, abuse digests, filters, and CSV neutralization. Dynamic admin queries select minimal list fields, full detail only after `contacts.view`, and workflow mutations only after `contacts.update`; export is a separate `contacts.export` route and creates no file. Contact data never enters shared caches, public DTOs, or generic analytics.
