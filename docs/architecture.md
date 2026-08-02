# Application Architecture

## Context and decision

Lingowhiz starts as a single modular Next.js App Router application. This modular monolith keeps deployment and transactions simple while preserving domain boundaries for later extraction. Server Components are the default; Client Components require an actual browser interaction. Route handlers define HTTP boundaries, and domain logic must remain independent of React and vendors.

Business domains will live in `src/features/<domain>` as they are introduced. Shared platform code is limited to configuration, errors, health, logging, security, and future infrastructure adapters. Empty directories are not created in advance.

## Boundaries

- `src/app`: routing, layouts, and HTTP presentation only.
- `src/features`: future domain-owned presentation, application, domain, and data-access code.
- `src/config`: validated configuration and no client-secret exposure.
- `src/server`: server-only cross-cutting infrastructure.
- `src/i18n`: locale-independent content contracts and catalogs.
- `src/styles`: primitive and semantic tokens plus shared primitive styling.
- `src/components/ui`: project-owned, domain-neutral primitives. Components remain server-compatible unless interactive state genuinely requires a Client Component.

External SMS, storage, analytics, error reporting, and rate limiting will be accessed through replaceable interfaces when their owning phase begins. No vendor adapter is selected in Phase 1.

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
