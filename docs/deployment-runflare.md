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

## Environment

Set `NODE_ENV=production`, a public absolute `APP_URL`, and optionally `LOG_LEVEL` and a non-secret `APP_VERSION`. Do not copy development environment files or secrets into the image or repository.

## Reverse proxy

The application may echo a syntactically valid `x-request-id`, but no security decision relies on proxy IP headers. Confirm which proxy headers Runflare overwrites, trusted-hop behavior, HTTPS termination, request size/time limits, and graceful shutdown before using client IPs for abuse controls.

## Pending

- Database provisioning and non-interactive migration commands: Phase 4 and release preparation.
- Durable object storage and media migration: pending the media/storage phase; local disk is not assumed persistent.
- Production hostname, TLS behavior, scaling, rollback, log retention, deploy hooks, and monitoring: verify in Phases 17–18.

## Public shell note

Phase 3 adds only statically rendered public routes and one small navigation Client Component. It introduces no runtime dependency, external asset request, database, or new environment variable. `public/logo.png` is not present; add and verify it before configuring image-specific caching.
