# Lingowhiz

Lingowhiz is a Persian-first, RTL language-institute platform planned for online and in-person learning. The repository is currently at **Phase 4: PostgreSQL and Prisma foundation**. It intentionally contains no authentication behavior, administration, course business data, placement workflow, or final homepage.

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
npm run test:e2e         # Playwright at four viewport widths
npm run build            # optimized production build
npm run start            # production server after build
npm run db:format        # format the Prisma schema
npm run db:validate      # validate Prisma configuration
npm run db:generate      # generate Prisma Client
npm run db:migrate:dev -- --name <name> # create a development migration
npm run db:migrate:status # inspect configured migration state
npm run db:seed          # idempotent reference seed
```

## Directory structure

```text
src/app/          Next.js routes and technical shell
src/app/(public)  Shared public layout and technical placeholder routes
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
```

Future business code will be grouped under `src/features/<domain>` when each domain is introduced. Empty speculative folders are intentionally absent.

## Git workflow

Codex does not commit or push. At the end of each phase, review `git diff`, run all validation commands, and commit manually only after approval.

## Current limitations

The internal, non-indexed component reference is available at `/design-system`. The public shell provides typed navigation, a keyboard-accessible mobile drawer, announcement, breadcrumbs, placeholder routes, and footer.

The system font stack remains provisional. Verified contact details, production hostname/Runflare database details, SMS delivery, authentication behavior, storage, business content, and all product features are intentionally deferred. See [database design](docs/database-design.md) for local PostgreSQL, migration, seed, test, and production procedures.

See [architecture](docs/architecture.md), [security](docs/security.md), [testing](docs/testing.md), and [Runflare deployment assumptions](docs/deployment-runflare.md).
