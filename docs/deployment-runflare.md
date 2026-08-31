# Runflare Production Deployment

This is the authoritative operator guide for the current Lingowhiiz repository. It records verified repository behavior and deliberately does not guess Runflare panel labels, PostgreSQL provider features, DNS records, or external-provider credentials.

## Verified managed Node.js builder

The real Runflare service uses a managed Node.js builder with behavior observed in deployment logs:

```text
FROM registry-pishgaman.runflare.com/public/nodejs24:2025-10-05
WORKDIR /app
COPY package*.json prism[a] yarn.loc[k] /app/
RUN npm install --force
COPY . /app
RUN rm -rf /app/Dockerfile
RUN npm run --if-present build
```

Consequences:

- The repository `Dockerfile` is not used by this service and Runflare removes it from `/app`.
- The first copy flattens `prisma/` contents into `/app`. `next.config.ts` therefore selects `tsconfig.build.json`, which excludes only the unintended root seed/test copies and production-irrelevant tests. The real `prisma/*` files remain included.
- Runflare installs with `NODE_ENV=production`; direct CSS build dependencies (`tailwindcss` and `@tailwindcss/postcss`) must remain in `dependencies`.
- The accepted build is the unchanged default `npm run build` (`next build`, Turbopack). It must not connect to PostgreSQL or require runtime secrets.
- `postinstall` generates Prisma Client. Install/build/start never migrate or seed.
- Node 24 and npm 11 are the repository contract. The exact managed image date is platform-controlled.

The project-owned Dockerfile preserves `prisma/` and remains useful for a future Docker service, but it is not authoritative for the current managed service, including runtime user behavior.

## Environment contract

In the Runflare environment editor, the name and value are separate fields. For example:

```text
Name: NODE_ENV
Value: production

Name: APP_URL
Value: https://lingowhiiz.com
```

Never enter `NODE_ENV=production` or `APP_URL=https://...` in a value field. Never put secrets in Git, documentation, build arguments, or logs.

### Required before the production build

| Variable   | Requirement                               | Secret | Accepted production value                                                                                  |
| ---------- | ----------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------- |
| `NODE_ENV` | Required platform mode                    | No     | `production`                                                                                               |
| `APP_URL`  | Required when building in production mode | No     | Public HTTP(S) origin; a non-loopback production host must use HTTPS, for example `https://lingowhiiz.com` |

No database, OTP, SMS, media, rate-limit, or session secret is required merely to compile. Route-local runtime rendering preserves this boundary.

### Required before production runtime

| Variable                  | Requirement                                                            | Secret | Accepted/recommended value                                                 |
| ------------------------- | ---------------------------------------------------------------------- | ------ | -------------------------------------------------------------------------- |
| `NODE_ENV`                | Required platform mode                                                 | No     | `production`                                                               |
| `APP_URL`                 | Required                                                               | No     | Confirmed public HTTPS origin                                              |
| `DATABASE_URL`            | Required by full production validation and database-backed domains     | Yes    | Provider-issued `postgresql://...`; preserve required TLS/query parameters |
| `OTP_HASH_SECRET`         | Required, 32–512 characters with at least 32 non-whitespace characters | Yes    | Generate outside the repository with `openssl rand -base64 48`             |
| `SMS_PROVIDER`            | Required production-safe selection                                     | No     | Exactly `production`; selects MeliPayamak                                  |
| `SMS_OTP_ENDPOINT`        | Required when the production SMS domain is exercised                   | Yes    | Newly rotated full MeliPayamak OTP API URL; never commit or log            |
| `MEDIA_STORAGE_PROVIDER`  | Required production-safe selection                                     | No     | Exactly `filesystem` for the mounted Runflare persistent disk              |
| `MEDIA_STORAGE_ROOT`      | Required for production media uploads                                  | No     | Exactly `/data/lingowhiiz-media`                                           |
| `MEDIA_PUBLIC_BASE_PATH`  | Required application delivery prefix                                   | No     | Exactly `/media`                                                           |
| `PUBLIC_BRANCHES_ENABLED` | Public catalog feature gate                                            | No     | Keep `false` until public Branch launch is approved                        |

The complete application environment is validated lazily when a runtime domain is used. Liveness deliberately reads only non-secret operational logging/version settings, while readiness and database-backed routes exercise database/domain validation. Configure the complete production-safe core set before exposing traffic.

### Optional/defaulted runtime settings

| Variable                      | Default / accepted values                                       | Secret | Purpose                                                                  |
| ----------------------------- | --------------------------------------------------------------- | ------ | ------------------------------------------------------------------------ |
| `DIRECT_URL`                  | Empty or provider-issued `postgresql://...`                     | Yes    | Prisma CLI/migration endpoint; runtime application queries do not use it |
| `LOG_LEVEL`                   | Production default `info`; `debug`, `info`, `warn`, `error`     | No     | Structured-log threshold; `info` is recommended                          |
| `APP_VERSION`                 | Absent or trimmed 1–100 characters                              | No     | Git short SHA/release tag in health and structured logs                  |
| `AUTH_COOKIE_NAME`            | `lingowhiiz_session`; valid cookie-token characters, 1–100      | No     | Session cookie name                                                      |
| `SESSION_TTL_SECONDS`         | `604800`; integer 900–2592000                                   | No     | Session validity                                                         |
| `OTP_LENGTH`                  | `6`; integer 6–8                                                | No     | Development-generated OTP length; verification accepts 6–12 digits       |
| `OTP_EXPIRATION_SECONDS`      | `300`; integer 60–600                                           | No     | Challenge expiry                                                         |
| `OTP_RESEND_COOLDOWN_SECONDS` | `60`; integer 30–300                                            | No     | Resend cooldown                                                          |
| `OTP_MAX_ATTEMPTS`            | `5`; integer 3–10                                               | No     | Verification attempt limit                                               |
| `SMS_API_KEY`                 | Optional non-empty string                                       | Yes    | Legacy reserved field; unused by the MeliPayamak adapter                 |
| `SMS_TEMPLATE_ID`             | Optional non-empty string                                       | No     | Legacy reserved field; unused by the MeliPayamak adapter                 |
| `SMS_SENDER`                  | Optional non-empty string                                       | No     | Legacy reserved field; unused by the MeliPayamak adapter                 |
| `SMS_TIMEOUT_MS`              | `5000`; integer 500–15000                                       | No     | SMS timeout boundary                                                     |
| `SMS_DEVELOPMENT_EXPOSE_OTP`  | `false`; `true` is rejected in production                       | No     | Development-only diagnostic                                              |
| `RATE_LIMIT_PROVIDER`         | `memory`; `shared` is rejected because no adapter exists        | No     | Limiter selection                                                        |
| `RATE_LIMIT_URL`              | Optional valid URL                                              | No     | Reserved; does not enable shared limiting                                |
| `RATE_LIMIT_TOKEN`            | Optional non-empty string                                       | Yes    | Reserved; does not enable shared limiting                                |
| `TRUST_PROXY`                 | `false` or `loopback`; keep `false` for Runflare until verified | No     | Forwarded client-address trust                                           |
| `MEDIA_STORAGE_ROOT`          | `.media-development` outside production                         | No     | Filesystem root; production uses the mounted `/data/lingowhiiz-media`    |
| `MEDIA_PUBLIC_BASE_PATH`      | `/media`                                                        | No     | Same-origin media delivery prefix; only `/media` is accepted             |
| `MEDIA_LOCAL_DIRECTORY`       | `.media-development`                                            | No     | Backward-compatible development-only `local` provider setting            |
| `MEDIA_MAX_FILE_SIZE_BYTES`   | `20000000`; integer 1024–50000000                               | No     | Shared UI/domain ceiling; Server Action adds 65536 bytes multipart room  |
| `MEDIA_S3_ENDPOINT`           | S3-compatible HTTPS endpoint                                    | Yes    | Required when media provider is `s3`                                     |
| `MEDIA_S3_REGION`             | Provider region/signing scope                                   | No     | Required when media provider is `s3`                                     |
| `MEDIA_S3_BUCKET`             | Durable media bucket                                            | No     | Required when media provider is `s3`                                     |
| `MEDIA_S3_ACCESS_KEY_ID`      | Object-storage access key                                       | Yes    | Required when media provider is `s3`                                     |
| `MEDIA_S3_SECRET_ACCESS_KEY`  | Object-storage secret key                                       | Yes    | Required when media provider is `s3`                                     |
| `MEDIA_PUBLIC_BASE_URL`       | Exact public bucket/CDN prefix                                  | No     | Required for `s3`; scopes CSP and Next Image                             |

`.env.example` is synchronized with these fields but contains development examples only; never upload it as production configuration verbatim.

### MeliPayamak secret entry

The endpoint path contains a credential and is a secret. The endpoint originally shared during development communication must be rotated/regenerated before public launch. Revoke the old endpoint if MeliPayamak supports revocation, and enter only the new endpoint in Runflare:

```text
Name:
SMS_OTP_ENDPOINT

Value:
<the newly rotated full MeliPayamak OTP API URL>
```

The value field contains only the URL; do not enter `SMS_OTP_ENDPOINT=https://...`. The application requires the secret lazily when `SMS_PROVIDER=production` actually exercises SMS, not during `npm run build`, liveness, or unrelated routes. See `docs/production-sms-melipayamak.md` for the non-production test contract and owner-only smoke procedure.

## Application URL, canonical host and TLS

`APP_URL` must be an absolute HTTP(S) origin with no credentials, path, query, or fragment. Non-loopback production URLs must use HTTPS. The application does not hardcode the production domain and has no explicit www/non-www redirect. If `APP_URL=https://lingowhiiz.com`, canonicals, robots host/sitemap, sitemap entries and JSON-LD logo URLs use that non-www origin. The owner/platform may converge alternate hostnames after choosing a policy.

Set the same final value before both build and runtime. `/robots.txt` is statically generated and retains the build-time origin; changing only the runtime environment does not rewrite that artifact. A deployment must be rebuilt after changing `APP_URL`.

Runflare or its upstream proxy may terminate TLS; the Node process need not own the TLS socket. Before enabling traffic, verify domain routing, the certificate, HTTP-to-HTTPS behavior, the chosen canonical hostname, and every public generated URL. Production responses emit `Strict-Transport-Security: max-age=31536000`; verify stable HTTPS before assigning the production hostname. `includeSubDomains` and preload are intentionally not asserted.

## PostgreSQL runtime and Prisma tooling

- The production target remains PostgreSQL 17; local Phase 16/17 verification may use PostgreSQL 18. No exact patch version is imposed.
- Application queries use only `DATABASE_URL` through one lazy process-wide Prisma Client and adapter pool.
- Prisma CLI tooling uses `DIRECT_URL` when non-empty, otherwise `DATABASE_URL` (`prisma.config.ts`).
- Seed and super-administrator bootstrap use `DATABASE_URL` directly. If the provider requires a direct endpoint for those operator tasks, supply that endpoint as `DATABASE_URL` for that explicit command only.
- A provider pooler may be used for application runtime if Prisma/adapter compatibility is confirmed. A direct endpoint may be required for migrations. Do not invent pool sizes or remove provider-required TLS parameters.
- The owner/provider controls credentials, TLS, allowlisting, least-privilege roles, connection limits, pooling, monitoring, backup encryption/retention, and restore testing.

### Manual migration pre-flight

- Confirm the deployed Git commit and green default build.
- Confirm the exact database hostname/database name and production environment.
- Confirm a current usable backup and record the owner-decided RPO/RTO.
- Confirm all migration files are tracked, historical migrations are unedited, and the expected current count is six.
- Run `npx prisma migrate status` with the intended production CLI URLs and review pending migration names.
- Stop if the target, backup, history, or pending set is unexpected.

### Manual migration procedure

After pre-flight and explicit owner approval:

```bash
npx prisma migrate status
npx prisma migrate deploy
npx prisma migrate status
```

Never use `prisma db push` or `prisma migrate dev` in production. Never place migration in install, build, start, postinstall, or a deployment hook. After deployment, verify readiness and smoke tests. Production migration was not run during repository verification.

### Seed policy

Seed is idempotent but manual and optional in production:

```bash
npm run db:seed
```

It synchronizes seven roles, 34 permissions, role-permission mappings, seven course categories, seven placement skill categories, and one intentionally incomplete/unpublished branch. It creates no users, courses, instructors, media, placement tests, attempts, contacts, Blog posts, FAQs, or Testimonials. Run it only after explicit owner review; never automate it.

### Super-administrator bootstrap

Bootstrap assigns the role only to an existing OTP-created user. It exposes no browser endpoint, creates no default user, contains no hardcoded credential, masks the phone in output, and requires explicit confirmation plus an exact production database hostname:

```bash
npm run admin:bootstrap -- --phone="+989xxxxxxxxx" --confirm --environment=production --confirm-host=<exact-database-hostname>
```

Use the intended `DATABASE_URL`, review the masked target, and run only after authentication and reference roles exist. Never automate bootstrap.

## Startup and process model

Runflare starts the current application with:

```bash
npm run start
```

This is plain `next start`: it runs no migration, seed, bootstrap, or destructive hook. Next reads `PORT` before application initialization and defaults to port 3000. `next start` defaults to `0.0.0.0`; the repository does not require or rely on a `HOSTNAME` environment variable for the managed service. If Runflare supplies `PORT`, preserve it.

Runflare controls the runtime user/privileges and process count; the repository Dockerfile's non-root user is not evidence about the managed service. The application writes no normal log file. Media writes temporary files only inside the configured media directory and atomically renames them into place. Development may create `.media-development`; production must use the mounted persistent disk and never the ephemeral application/container filesystem.

## Runflare persistent media disk

Create and attach the persistent disk before enabling production uploads:

- Application: Lingowhiiz application.
- Mount path: `/data/lingowhiiz-media`.
- Initial size: 2 GB. Capacity may be increased later, but Runflare disks cannot be reduced in size.
- Environment: `MEDIA_STORAGE_PROVIDER=filesystem`, `MEDIA_STORAGE_ROOT=/data/lingowhiiz-media`, and `MEDIA_PUBLIC_BASE_PATH=/media`.
- Redeploy the application after attaching or changing the disk or its environment variables, then verify the admin media availability state and perform an owner-controlled upload/view/delete smoke test.

Deleting the persistent disk permanently destroys the uploaded media stored on it. A PostgreSQL backup contains only media metadata and relative storage keys; it does not back up the image binaries. Back up the disk separately and test restoration. The filesystem provider assumes one application replica with the disk mounted read/write. Do not scale to multiple replicas unless Runflare guarantees the same disk is safely shared by all replicas and the application concurrency model has been reviewed.

## Health and readiness

- `GET /api/health`: liveness. Returns `200`, `status: "ok"`, timestamp and optional safe `APP_VERSION`; it performs no database query.
- `GET /api/health/ready`: readiness. Executes a two-second `SELECT 1`; returns `200`/`ready` when healthy and `503`/`unavailable` on missing/unavailable/timed-out database access.
- Both responses are `no-store`, include a safe request ID, and expose no host, credential, SQL, stack or provider detail.

Configure Runflare health checks to target the verified application paths above using the platform's supported health-check settings. Liveness shows that the process can serve requests; readiness must fail when the required database is unavailable. Do not invent `/api/health/live`.

## Proxy and rate limiting

Keep `TRUST_PROXY=false` until Runflare documents or the owner verifies whether it overwrites `X-Forwarded-For`, the trusted hop count/immediate upstream, forwarded protocol behavior, and the authoritative original-client-IP header. No IP range or proxy chain is assumed. With trust disabled, abuse controls use an intentionally generic network identity.

The current limiter is bounded to 10,000 process-local entries, prunes expired entries, and fails closed at capacity. It is suitable only for a single application process/instance. Multiple workers or replicas each enforce independent limits. Horizontal scaling requires a real shared adapter or explicit risk acceptance; `RATE_LIMIT_PROVIDER=shared` currently fails validation.

## Logging and monitoring

Structured JSON logs go to stdout, obey `LOG_LEVEL`, recursively redact credentials and personal/content key families, and include timestamp, severity, safe environment, optional `APP_VERSION`, message, and supplied request-ID metadata. Database/readiness errors remain generic. Use `LOG_LEVEL=info`; log collection and retention are platform/operator responsibilities. Avoid indefinite retention of sensitive operational logs.

Without adding a vendor SDK, monitor at minimum process uptime/restarts, deploy state, both health endpoints, HTTP 5xx rate, latency, database readiness failures, redacted `sms_provider_request` outcomes, initial post-deploy logs, persistent-disk attachment, and free disk capacity. Treat `ENOSPC` upload failures as an operational capacity incident.

## Authentication, storage and design-system boundaries

- Production must select `SMS_PROVIDER=production` and configure the newly rotated secret `SMS_OTP_ENDPOINT`. This selects MeliPayamak; provider/configuration/response/finalization failures invalidate or avoid a usable challenge and do not fall back to development. Never use development OTP exposure in production, and do not claim production login operational until the owner completes the manual SMS smoke test.
- Use `MEDIA_STORAGE_PROVIDER=filesystem` with the Runflare disk mounted at `/data/lingowhiiz-media`. The application stores opaque dated relative keys, writes files atomically, and serves authorized content from `/media/...`; database rows never contain absolute filesystem paths or image bytes. Missing/unwritable configuration disables upload controls and fails storage mutations closed while ordinary application routes continue to work.
- The current upload action buffers each accepted image in application memory. Keep `MEDIA_MAX_FILE_SIZE_BYTES` finite and confirm any Runflare/upstream request-body limit is at least the configured value plus 65,536 bytes. A later browser-to-object-storage signed-upload flow may be preferable for larger-scale media.
- `/design-system` contains no secrets or privileged operational action, has `noindex,nofollow`, and is excluded by robots. It may remain publicly reachable under the current product decision; reassess if internal/sensitive material is added.
- `/admin` is server-authenticated/RBAC-protected, `noindex`, private/no-store, and has no default administrator, public bootstrap route, or seeded credential.

## Caching and static assets

Published public database data uses the existing 300-second application cache with targeted route revalidation after successful mutations. Account, admin, auth, contacts and private placement data remain uncached/private. Deployments do not turn private data into shared cache entries.

`/logo.png` uses Next's public-file response policy and optimized `/_next/image` requests use framework caching. Fingerprinted `/_next/static` assets are immutable. Do not add a blanket cache header that could capture private responses.

## Deployment order and smoke checks

Recommended order:

1. Verify the intended repository commit and green validation/build.
2. Verify environment names and values separately in Runflare.
3. Create/attach the 2 GB persistent disk at `/data/lingowhiiz-media`, configure the three media variables, and verify a separate media-backup procedure.
4. Verify current database backup and target.
5. Review migration status; if nothing is pending, skip migration.
6. Manually deploy reviewed migrations.
7. Deploy/restart the application.
8. Verify liveness and readiness.
9. Run read-only public/private-guard smoke checks.
10. Review structured logs and monitor the initial period.

Read-only smoke paths:

```text
Public: / /about /courses /instructors /placement-test /contact /blog /faq
Static/SEO: /robots.txt /sitemap.xml /logo.png
Health: /api/health /api/health/ready
Auth: /login
Guards: /account /admin
```

Expect `/branches` to return 404 while `PUBLIC_BRANCHES_ENABLED=false`. Other public/SEO/assets must resolve, liveness/readiness must reflect process/database health, and unauthenticated account/admin requests must follow their safe login/denial behavior. Check canonical, robots host/sitemap, sitemap records and JSON-LD logo URLs against the configured production origin. Do not mutate data in a smoke check.

## Failure and rollback

If build fails, do not migrate; retain the prior successful deployment where platform behavior supports it and inspect the build log. If migration succeeds but application deployment fails, do not edit migration history or blindly reverse SQL. Assess backward compatibility and redeploy a compatible known-good/new application or apply a reviewed forward corrective migration. Restore a verified backup only by deliberate operator decision with understood data-loss implications.

Application rollback means redeploying a known-good Git commit. Prisma production migrations are treated as forward-only operationally. Database recovery is a provider/owner procedure using a reviewed forward fix or verified backup. Maintain periodic restore drills and owner-approved RPO/RTO; repository code cannot verify provider backups.

## Known launch limitations

- Launch blocker until owner verification: the production SMS adapter is implemented, but the originally shared endpoint credential must be rotated, entered as a Runflare secret, and verified with one owner-controlled manual OTP smoke test.
- Launch blocker until owner completes it: production database/service, required environment, backup, manual migration, domain and TLS must exist and pass smoke checks.
- High operational: production uploads remain unavailable until the Runflare persistent disk is attached read/write, the filesystem variables are configured, and upload/view/delete are smoke-tested.
- High operational: deleting the disk loses uploaded binaries, and database backup alone cannot restore them.
- High operational: horizontal scaling is unsafe without a shared limiter or explicit risk acceptance.
- High operational: Runflare proxy behavior and database backup/restore are not yet owner-verified.
- Medium operational: external monitoring/log-retention policy and purpose-built favicon/touch/OG assets remain unresolved.
