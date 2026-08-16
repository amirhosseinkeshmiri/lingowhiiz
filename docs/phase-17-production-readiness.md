# Phase 17 Production Readiness

This checklist prepares the current repository for Runflare. It is not authorization to deploy, migrate, seed, change DNS, or access production services.

## Before First Production Deploy

- [ ] Intended Git commit and release notes are verified.
- [ ] `npm run build` and the production-only clean build are green.
- [ ] Phase 17 test, migration-replay, seed-idempotency and artifact checks are reviewed.
- [ ] No `.env`, credential, dump, coverage, Playwright report, `.next`, or local media/database data is tracked.
- [ ] Runflare is configured for the verified Node 24 managed-builder model; the repository Dockerfile is not assumed to run.

## Environment

- [ ] Environment names and values are entered in separate Runflare fields.
- [ ] `NODE_ENV` value is exactly `production`.
- [ ] `APP_URL` is the confirmed public HTTPS origin with no path/query/fragment.
- [ ] The same final `APP_URL` is present during build and runtime; the deployment is rebuilt after any origin change.
- [ ] `DATABASE_URL` comes from the approved database provider and retains required TLS parameters.
- [ ] `DIRECT_URL` is set only if a separate Prisma CLI endpoint is supplied.
- [ ] `OTP_HASH_SECRET` is generated outside Git with `openssl rand -base64 48` and stored only in the runtime secret manager.
- [ ] `SMS_PROVIDER=production`, `SMS_DEVELOPMENT_EXPOSE_OTP=false`, and the unresolved fail-closed SMS impact are accepted.
- [ ] `MEDIA_STORAGE_PROVIDER=disabled` until durable storage exists.
- [ ] `RATE_LIMIT_PROVIDER=memory` and `TRUST_PROXY=false` until their replacement/verification work is approved.
- [ ] `LOG_LEVEL=info`; optional `APP_VERSION` is a non-secret Git short SHA or release tag.
- [ ] No real secret appears in repository files, documentation, screenshots, tickets, or logs.

## Database

- [ ] PostgreSQL 17-compatible service, credentials, TLS, allowlisting and least-privilege roles are verified.
- [ ] Runtime pooler/direct endpoint responsibilities are understood.
- [ ] Connection limits and single process/instance launch capacity are approved.
- [ ] Current backup is confirmed usable; retention, encryption, RPO and RTO are owner decisions.
- [ ] A periodic restore drill is scheduled and documented by the operator/provider.

## Migration

- [ ] Target hostname/database and production environment are independently confirmed.
- [ ] All expected migration files are tracked and historical migrations are unchanged.
- [ ] Current/pending migration names are reviewed with `npx prisma migrate status`.
- [ ] A usable backup is confirmed before `npx prisma migrate deploy`.
- [ ] `prisma db push` and `prisma migrate dev` are not used in production.
- [ ] Post-migration status and readiness are verified.
- [ ] Seed remains manual and is run only after explicit owner approval.

## Runflare Build

- [ ] Default `npm run build` remains unchanged and uses Turbopack.
- [ ] `tsconfig.build.json` and the Next TypeScript config path remain intact.
- [ ] Tailwind/PostCSS build packages remain production dependencies.
- [ ] Build requires no database, migration, seed, SMS, storage or private runtime secret.
- [ ] Prisma generation succeeds during install.

## Domain/TLS

- [ ] Domain routing to Runflare and certificate issuance are verified.
- [ ] HTTP-to-HTTPS behavior is verified.
- [ ] The owner-selected canonical hostname matches `APP_URL`.
- [ ] Alternate www/non-www hosts converge only under an explicit owner policy.
- [ ] HSTS is accepted only after stable HTTPS is confirmed.

## Health

- [ ] Runflare health settings target `/api/health` for liveness.
- [ ] Runflare health settings target `/api/health/ready` for database readiness.
- [ ] Healthy database returns readiness 200; unavailable database returns generic 503 while liveness remains 200.
- [ ] Health responses expose no credentials, hostnames, SQL or stack traces.

## Authentication

- [ ] Production SMS adapter and credentials are approved, implemented and tested before public OTP login launch.
- [ ] Development OTP exposure is unavailable in production.
- [ ] Super-administrator bootstrap targets an existing OTP-created user and requires explicit host confirmation.
- [ ] No default administrator or browser bootstrap endpoint exists.

## Storage

- [ ] Production media provider remains disabled until durable object storage is approved.
- [ ] No deployment decision relies on Runflare/container filesystem persistence.
- [ ] Existing public content is verified without media upload.

## Rate Limiting

- [ ] Launch is one application process/instance, or the owner explicitly accepts per-process limits.
- [ ] Horizontal scaling is blocked pending a real shared limiter.
- [ ] Bounded in-memory capacity/fail-closed behavior is included in monitoring expectations.

## Proxy

- [ ] `TRUST_PROXY=false` remains configured.
- [ ] Runflare overwrite behavior for forwarding headers, immediate upstream, hop count and forwarded protocol is verified before any future change.
- [ ] No assumed trusted range or client-IP header is configured.

## Monitoring

- [ ] Process uptime/restarts and deploy state are monitored.
- [ ] Liveness/readiness, HTTP 5xx rate, latency and database failures are monitored.
- [ ] Structured JSON stdout logs are collected at `info` level with a bounded retention policy.
- [ ] Optional `APP_VERSION` enables deployment correlation.
- [ ] SMS/storage alerts are added only when those providers exist.

## Smoke Tests

- [ ] Public routes: `/`, `/about`, `/courses`, `/instructors`, `/branches`, `/placement-test`, `/contact`, `/blog`, `/faq`.
- [ ] SEO/assets: `/robots.txt`, `/sitemap.xml`, `/logo.png`.
- [ ] Health: `/api/health`, `/api/health/ready`.
- [ ] Authentication presentation: `/login`.
- [ ] Unauthenticated guards: `/account`, `/admin`.
- [ ] Production canonicals, robots host/sitemap, sitemap entries and JSON-LD logo use `APP_URL`.
- [ ] Security headers, private no-store behavior and initial structured logs are reviewed.

## Rollback

- [ ] Previous known-good Git commit is recorded.
- [ ] A build failure does not trigger migration.
- [ ] Application rollback uses a compatible known-good commit.
- [ ] Applied migration history is never edited or blindly reversed.
- [ ] Database recovery uses a reviewed forward fix or deliberate restore of a verified backup.

## Known Blockers

- [ ] Launch blocker: approved production SMS delivery is implemented and verified.
- [ ] Launch blocker: production database, required environment, backup and manual migrations are ready.
- [ ] Launch blocker: production domain/TLS and health checks pass.
- [ ] High operational: durable media storage remains unavailable.
- [ ] High operational: distributed rate limiting remains unavailable.
- [ ] High operational: proxy chain and backup/restore behavior remain unverified until owner/platform confirmation.
- [ ] Medium operational: monitoring/log-retention policy and purpose-built favicon/touch/OG assets remain incomplete.

## Launch Decision

- [ ] Every launch blocker above is resolved or the owner explicitly stops launch.
- [ ] Phase 18 final QA evidence is reviewed.
- [ ] Owner records the final go/no-go decision; repository verification alone does not authorize production release.

## Compact Operator Checklist

```text
[ ] Commit SHA verified
[ ] Environment names/values verified
[ ] Backup verified
[ ] Migration status reviewed
[ ] Manual migration completed or confirmed unnecessary
[ ] Runflare deployment green
[ ] Liveness green
[ ] Readiness green
[ ] Public/SEO smoke green
[ ] Account/admin guards green
[ ] Security headers/private caching green
[ ] Initial logs reviewed
[ ] Monitoring window completed
```
