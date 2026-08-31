# Lingowhiiz

Lingowhiiz (لینگوویز) is a Persian-first, RTL language-academy platform with a managed catalog, placement-test authoring and trusted learner attempts, a database-backed contact/support workflow, centralized RBAC, and secure authentication. Enrollment, payment, and broader portals remain out of scope.

## Stack

- Node.js 24 LTS and npm 11
- Next.js 16 App Router, React 19, and strict TypeScript 6
- Tailwind CSS 4 with the official navy `#0f2a45` and yellow `#feb30c` semantic palette
- Zod for runtime environment validation
- PostgreSQL 17 target with Prisma ORM/Client 7.9.1
- Vitest, Testing Library, and Playwright
- ESLint 9 and Prettier 3
- Project-owned accessible UI primitives and Axe browser checks

## Requirements and installation

Install Node.js 24 (the `.nvmrc` records the major version), then install the exact lockfile dependencies:

```bash
nvm use
npm install
cp .env.example .env.local
```

`APP_URL` is optional locally and required in production. `DATABASE_URL` is the server-only runtime connection and is required in production; `DIRECT_URL` is the optional direct migration connection. Never commit secret-bearing environment files.

## Commands

```bash
npm run dev              # local development server
npm run format:check     # formatting validation
npm run lint             # ESLint
npm run typecheck        # strict TypeScript
npm run test             # unit tests and coverage
npm run test:integration # foundation integration tests
npm run test:e2e         # Playwright across nine viewport widths
npm run build            # optimized production build
npm run start            # production server after build
npm run db:format        # format the Prisma schema
npm run db:validate      # validate Prisma configuration
npm run db:generate      # generate Prisma Client
npm run db:migrate:dev -- --name <name> # create a development migration
npm run db:migrate:status # inspect configured migration state
npm run db:seed          # idempotent reference seed
npm run admin:bootstrap -- --phone="+989xxxxxxxxx" --confirm # owner-operated only
```

## Directory structure

```text
src/app/          Next.js routes and technical shell
src/app/(public)  Shared public layout, homepage, and managed catalog routes
src/features/catalog Course, instructor, category, schedule, and branch domain
src/features/media Validated media policy and storage adapter boundary
src/features/homepage Typed static homepage content and section contracts
src/components/public Public header, navigation, breadcrumbs, and footer
src/components/ui Project-owned design-system primitives
src/config/       validated runtime configuration
src/i18n/         locale configuration and message catalogs
src/server/       server-only errors, health, logging, and security
prisma/           schema, immutable migrations, and reference seed
src/styles/       reversible semantic design tokens
src/test/         shared test setup
e2e/              browser, responsive, RTL, and accessibility tests
docs/             architecture, security, testing, and deployment notes
docs/sources/     canonical, non-public product source documents
```

Business code is grouped under `src/features/<domain>` as each domain is introduced. Empty speculative folders are intentionally absent.

## Git workflow

Codex does not commit or push. At the end of each phase, review `git diff`, run all validation commands, and commit manually only after approval.

## Current limitations

The internal, non-indexed component reference is available at `/design-system`. The public shell provides typed navigation, a keyboard-accessible mobile drawer, announcement, breadcrumbs, homepage, database-backed catalog/content routes, learner account surfaces, and footer. Homepage decisions are documented in [homepage](docs/homepage.md).

The system font stack remains provisional. Production media uses the application filesystem only when a Runflare persistent disk is mounted and `MEDIA_STORAGE_ROOT` is configured; otherwise uploads fail closed while the rest of the application remains available. The MeliPayamak production OTP adapter is implemented but remains launch-blocked until the owner rotates/configures its secret endpoint and completes manual production verification. Verified contacts, production hostname/Runflare details, distributed rate limiting, real catalog content, and later product features remain deferred. See [Runflare deployment](docs/deployment-runflare.md), [production SMS](docs/production-sms-melipayamak.md), [authorization](docs/authorization.md), and [database design](docs/database-design.md).

See [architecture](docs/architecture.md), [security](docs/security.md), [testing](docs/testing.md), and [Runflare deployment assumptions](docs/deployment-runflare.md).

## Canonical product source

`docs/sources/lingowhiiz-site-structure.docx` is authoritative for initial public information architecture and content, subject to engineering safety and approved phase boundaries. The structured extraction and missing-data register are in [product source](docs/product-source-lingowhiiz.md), with precedence and phase mapping in [product requirements](docs/product-requirements.md). Official names are **Lingowhiiz** and **لینگوویز**; legacy technical identifiers are documented rather than renamed automatically.

Phase 9 placement-test authoring, immutable publication versioning, and private review foundations are documented in [placement-test management](docs/placement-test-management.md).

Phase 10 execution, scoring, results, and history are documented in [placement-test attempts](docs/placement-test-attempts.md).

Phase 11 provides a real guest/authenticated contact form, layered abuse protection, private admin workflow/history, and bounded CSV export. No phone, address, map, public email, social link, office hour, response-time promise, SMS/email notification, or fake contact record is supplied; see [contact management](docs/contact-management.md).
