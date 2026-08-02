# Lingowhiz

Lingowhiz is a Persian-first, RTL language-institute platform planned for online and in-person learning. The repository is currently at **Phase 2: RTL design system**. It intentionally contains no courses, authentication, administration, placement tests, database, public shell, or final brand palette.

## Stack

- Node.js 24 LTS and npm 11
- Next.js 16 App Router, React 19, and strict TypeScript 6
- Tailwind CSS 4 with centralized provisional semantic tokens
- Zod for runtime environment validation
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

`APP_URL` is optional locally and required in production. Never commit `.env.local` or another environment file containing secrets.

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
```

## Directory structure

```text
src/app/          Next.js routes and technical shell
src/components/ui Project-owned design-system primitives
src/config/       validated runtime configuration
src/i18n/         locale configuration and message catalogs
src/server/       server-only errors, health, logging, and security
src/styles/       reversible semantic design tokens
src/test/         shared test setup
e2e/              browser, responsive, RTL, and accessibility tests
docs/             architecture, security, testing, and deployment notes
```

Future business code will be grouped under `src/features/<domain>` when each domain is introduced. Empty speculative folders are intentionally absent.

## Git workflow

Codex does not commit or push. At the end of each phase, review `git diff`, run all validation commands, and commit manually only after approval.

## Current limitations

The internal, non-indexed component reference is available at `/design-system`. It remains deployable in Phase 2 because it contains no secrets or environment data; production removal or protection will be reconsidered when authorization exists.

The palette and system font stack are provisional. Brand assets, Image 1, the separate UI/UX reference, production hostname, Runflare service details, database, SMS, storage, authentication, business content, and all product features are intentionally deferred.

See [architecture](docs/architecture.md), [security](docs/security.md), [testing](docs/testing.md), and [Runflare deployment assumptions](docs/deployment-runflare.md).
