# Runflare Deployment — Phase 1 Assumptions

This document records configuration needed by the application. Runflare-specific behavior remains an assumption until verified against the selected service and production account.

## Runtime contract

- Node.js: 24 LTS (`.nvmrc`, `package.json#engines`)
- Package manager: npm 11 (`packageManager`)
- Install: `npm ci`
- Build: `npm run build`
- Start: `npm run start`
- Health: `GET /api/health`
- Readiness: `GET /api/health/ready`

Next.js reads the `PORT` environment variable when supplied by the hosting platform; otherwise it defaults to 3000. Confirm Runflare's port injection, Node 24 availability, working directory, install command, start command, and health-check configuration before the first deployment.

## Managed-builder production dependency installation

The production build log verifies that Runflare installs packages while `NODE_ENV=production` and uses an npm install equivalent to `npm install --force`. npm consequently omits root `devDependencies` before Runflare invokes `npm run build`. A clean local reproduction with `NODE_ENV=production npm ci` produced the same dependency boundary: the Next.js-owned PostCSS package remained installed, while the project-configured `@tailwindcss/postcss` plugin and the `tailwindcss` package imported by `src/app/globals.css` were absent. Next.js then failed while evaluating `postcss.config.mjs`.

Packages directly required by the production CSS build therefore belong in `dependencies`, even though they are not application runtime libraries. Test, lint, format, Playwright, and Vitest packages remain in `devDependencies`; they are not required by `npm run build`. The `postinstall` lifecycle continues to generate Prisma Client only. Neither install nor build runs migrations or seed, and production migration remains the manual owner operation `npx prisma migrate deploy`.

## Managed-builder TypeScript compatibility

The supplied Runflare build log verifies that its managed Node.js builder performs `COPY package*.json prism[a] yarn.loc[k] /app/` before dependency installation. Docker directory-copy semantics place the contents selected from `prisma/` directly in `/app`, temporarily creating unintended root files such as `seed.ts`, `seed-data.ts`, and `seed-data.test.ts`. The later `COPY . /app` preserves those root copies alongside the correctly located `prisma/*` files. A root `seed-data.ts` cannot resolve imports that are valid from `prisma/seed-data.ts`, so including the stray copy in Next.js type checking breaks the managed build.

Next.js production builds use `tsconfig.build.json` through the existing `next.config.ts`. That build configuration extends the canonical `tsconfig.json`; it excludes the three unintended root-level TypeScript copies plus test files, test setup, E2E files, and their runner configuration because production-only npm installs omit those testing packages. It does not exclude the real files under `prisma/` or application source. `npm run typecheck` continues to use the unchanged canonical `tsconfig.json` and validates tests during development and CI. Next.js continues to block production builds on genuine application TypeScript errors; build-error suppression is not enabled.

The project-owned `Dockerfile` preserves the `prisma/` directory and remains available for a future Docker-service deployment. The verified managed Node.js builder behavior above does not consume that Dockerfile. Neither deployment path runs migrations or seed automatically. After backup and review, production migrations remain an explicit owner operation:

```bash
npx prisma migrate deploy
```

## Environment

Set `NODE_ENV=production`, a public absolute `APP_URL`, and optionally `LOG_LEVEL` and a non-secret `APP_VERSION`. Do not copy development environment files or secrets into the image or repository.

Phase 5 also requires a unique `OTP_HASH_SECRET`, cookie/session/OTP policy values, and `SMS_PROVIDER=production`. `APP_URL` must be an origin-only HTTP(S) URL and non-loopback production values must use HTTPS. The current production SMS provider is a fail-closed boundary; deploy authentication only after implementing an approved vendor. The development provider and OTP exposure switch are rejected in production. HTTPS is mandatory for the Secure `__Host-` cookie. Memory rate limiting is bounded but unsuitable for multiple replicas; selecting `shared` fails validation until a real adapter exists. Do not trust forwarded IP headers until Runflare's proxy chain is verified. Expired rows are invalid immediately; retention cleanup can be scheduled later.

Phase 6 adds dynamic private `/admin` routes and no environment variable. After manually verifying migration status and backing up reference data, run the additive seed explicitly. The owner may then bootstrap an existing OTP-authenticated identity with placeholders only:

```bash
npm run db:migrate:status
npm run db:seed
npm run admin:bootstrap -- --phone="+989xxxxxxxxx" --confirm --environment=production --confirm-host=<database-host>
```

Never automate bootstrap or target assignment in Runflare settings. It creates no user and writes a bounded audit event. Production SMS remains deferred; no vendor call or SDK is present. HTTPS, proxy verification, and the single-process rate-limit limitation remain unchanged.

## Reverse proxy

The application may echo a syntactically valid `x-request-id`, but no security decision relies on proxy IP headers. Confirm which proxy headers Runflare overwrites, trusted-hop behavior, HTTPS termination, request size/time limits, and graceful shutdown before using client IPs for abuse controls.

The application sends an enforced CSP and modern isolation headers on every route. Production also sends `Strict-Transport-Security: max-age=31536000`; do not deploy a hostname until HTTPS is consistently available. `includeSubDomains` and preload are intentionally not asserted without owner verification of the full domain. Auth/admin/account/learner-result and API boundaries are explicitly private/no-store.

## Pending

- Runflare database hostname, SSL, pooler, roles, allowlisting, backup, and restore behavior require owner-panel confirmation.
- Durable object storage and media migration: pending the media/storage phase; local disk is not assumed persistent.
- Production hostname, TLS behavior, scaling, rollback, log retention, deploy hooks, and monitoring: verify in Phases 17–18.

## Public shell note

Phase 3 added public routes and one small navigation Client Component. Database-backed public routes now render at request time without requiring PostgreSQL during compilation. The approved unchanged logo is publicly available at `/logo.png`; linked presentations use Next Image with stable dimensions, and evidence-backed structured data derives its absolute URL from `APP_URL`. Purpose-built favicon, touch-icon, and Open Graph artwork remain deployment inputs rather than crops of the padded wordmark.

## PostgreSQL and migrations

Target a separate PostgreSQL 17 service, preferably in the same region. Configure secret `DATABASE_URL` for the pooled application connection and `DIRECT_URL` for administration if supplied. Preserve required SSL parameters and confirm pooler compatibility, replica connection limits, public access/allowlisting, least-privilege roles, backups, and restore procedures.

`postinstall` generates Prisma Client but does not connect to PostgreSQL. Build, start, and Git push never migrate. After verifying a backup, the owner manually runs:

```bash
DATABASE_URL="<runflare-application-or-direct-url>" DIRECT_URL="<runflare-direct-url-if-required>" npx prisma migrate status
DATABASE_URL="<runflare-application-or-direct-url>" DIRECT_URL="<runflare-direct-url-if-required>" npx prisma migrate deploy
```

The initial migration creates new tables and has no backfill. Verify readiness afterward. On failure, stop rollout and restore or forward-fix; never rewrite an applied migration. Readiness performs a two-second `SELECT 1`, returns 503 without connection detail when unavailable, and liveness stays database-independent.

Phase 8 adds migration `20260803075156_add_courses_instructors_branches_media`. Review a backup and migration SQL, run `prisma migrate status`, manually deploy, run the idempotent seed twice if desired, and verify exactly one incomplete `main-branch` draft plus the seven draft reference categories. The seed does not overwrite owner edits or create users, instructors, media, schedules, prices, contacts, or published courses.

Set `MEDIA_STORAGE_PROVIDER=disabled` in production until durable object storage is selected and implemented. `local` and `MEDIA_LOCAL_DIRECTORY` are development-only; Runflare filesystem durability is not assumed. `MEDIA_MAX_FILE_SIZE_BYTES` bounds validated uploads. There are no storage secrets, SDK, automatic migration, production SMS change, or provider-specific hostname claim. Public cache revalidation is path-based after successful mutations; public catalog pages also use a five-minute revalidation interval.

## Brand and source alignment

Public metadata uses Lingowhiiz and visible Persian UI uses لینگوویز. Legacy infrastructure identifiers are not renamed automatically. The canonical DOCX is repository documentation only and must not be copied to `public`, served as a static asset, or included in a public download route. This maintenance task adds no environment variable, deployment service, database migration, or startup behavior.

## Phase 9 migration

Deploy `20260803092402_add_placement_test_authoring_and_review_foundation` before application rollout. It is additive and has no production backfill. The seed adds permissions, role mappings, and seven skill categories only; it creates no tests, questions, attempts, results, or users. No production migration was executed during implementation.

## Phase 10 private execution

Manually deploy `20260803133000_complete_placement_attempt_execution` only after backup and confirmation that no Phase 9 production answer rows exist. Attempt/result/history routes require PostgreSQL and correct server time and must never use shared caches. Memory rate limiting remains single-process; proxy trust, production SMS, production storage, and automated expiration cleanup remain deferred.

## Phase 11 contact workflow

Manually review and deploy `20260808124803_add_contact_support_management` after backup; it is additive, has no backfill, and creates no contact/user/content data. Run the existing seed twice to synchronize permissions and verify all contact tables remain empty. Contact messages, phone/email, notes, attribution, and histories are private personal data: include them in encrypted backup/restore and access-retention planning, never shared caching or broad logs.

The public form uses no CAPTCHA, email provider, SMS confirmation, file attachment, or object storage. Verified phone/address/map/Bale/Telegram/Instagram/public email/hours remain absent. Memory rate limiting is inadequate across replicas; implement the existing shared-limiter boundary before scaling. Confirm Runflare body limits and proxy overwrite/trust before using client-network differentiation. CSV export is permission-protected, bounded, generated on demand, formula-neutralized, audited, and never written to local or object storage. Build/start do not migrate; no automatic or production operation was performed in Phase 11 development.
