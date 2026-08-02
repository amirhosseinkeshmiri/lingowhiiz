# Phase 0 Repository, Asset, and Requirement Audit

Audit date: 2026-08-01

## Scope and method

The workspace root and its non-Git files were enumerated, likely design-asset names were searched, and Git metadata was queried. The supplied master prompt is the only project artifact available outside the workspace. No application code was changed or created during this phase.

## Repository structure

The workspace `/Users/amirkeshmiri/Developer/work/lingowhiz` is empty. It has no files, subdirectories, or `.git` directory. Consequently there is no branch, history, dirty working tree, or ignore configuration to assess.

## Current stack and code quality

| Area | Finding |
| --- | --- |
| Framework / runtime | Not established |
| Package manager / lockfile | Not established |
| Application source / API | None |
| Database / migrations | None |
| Environment configuration | None |
| UI components / design system | None |
| Tests / CI | None |
| Deployment configuration | None |
| `.gitignore` | Missing |
| Existing code quality | Not assessable because no code exists |

There is no legacy code or compatibility constraint. Phase 1 can establish a strict baseline without migration work, but dependency versions must be selected and recorded at implementation time.

## Asset inventory

| Asset class | Inventory |
| --- | --- |
| Images / screenshots | None |
| “Image 1” candidates | None |
| Logos / icons | None |
| Fonts / licenses | None |
| PDFs / design exports | None |
| Markdown / text references in repository | None |
| Figma exports / UI kits | None |

Searches for names resembling `image-1`, `image1`, `01`, `palette`, `colors`, and `brand` found no candidates. The attached master prompt references Image 1 but does not contain or identify it. No visual inventory can therefore be generated.

### Image 1 decision

Image 1 is **missing**, rather than ambiguously identified. Until it is supplied, the visual architecture will use semantic token names in a single theme boundary. Phase 2 should populate conservative, accessible placeholder values and record them as placeholders. Replacing them after Image 1 is provided must require changing tokens and documentation only—not components. No claim is made that placeholder colors represent the intended brand.

## UI/UX source finding

No repository UI/UX source, skill file, design brief, screenshot, or reference document exists. The master prompt itself supplies strong product-level UI constraints, summarized in `docs/ui-ux-audit.md`. This is a requirements interpretation, not a review of a missing source asset.

## Product requirement summary

The target is a commercial Persian-first, structurally RTL, mobile-first language-institute platform for online and in-person courses. Its critical domains are public content and course discovery, secure Iranian-mobile OTP authentication, student accounts, server-authorized administration, a version-safe database-backed placement test, contact/support workflow, structured content, SEO, accessibility, observability, testing, and Runflare readiness.

The required quality posture is WCAG 2.2 AA, strict typed trust boundaries, PostgreSQL integrity, server-side authorization and scoring, privacy-conscious logging/analytics, optimized server rendering, replaceable external-service adapters, and incremental manually committed delivery.

## Technical gaps

- Everything required for build and runtime is absent: project manifest, lockfile, runtime declaration, source tree, configuration, tests, and documentation.
- Brand source, logo, imagery, font files/licenses, and the named UI/UX source are absent.
- Product facts are unknown: institute name, legal entity, addresses, contacts, verified statistics, policies, course catalog, instructors, pricing, and editorial content.
- Production service choices are unknown: SMS, object storage, rate-limit store, analytics, and error reporting.
- Runflare service/database capabilities and the production hostname are not yet supplied.

## Safe placeholders and adapters

Missing vendor choices will be represented behind SMS, storage, rate-limit, analytics, and error-reporting interfaces. Unknown institute content will use clearly replaceable, non-superlative Persian sample copy and structured seed data. Unknown brand colors will remain centralized theme tokens. Development-only adapters must fail closed in production. No production secret, fake verification path, fabricated statistic, or local-disk durability assumption is permitted.

## Deployment constraints

- Runflare must support the selected Node.js runtime, a long-running Next.js service, environment variables, health checks, and outbound connectivity.
- PostgreSQL must be external or managed; application containers must be treated as ephemeral.
- Production deploys need an explicit, non-interactive migration step and a compatible rollback plan.
- Media must target durable object storage; local uploads cannot be assumed persistent.
- Reverse-proxy headers and trusted-proxy behavior must be verified before using client IPs for security decisions.
- Build/start commands, Node version, package-manager version, health endpoint, logs, environment contract, and administrator bootstrap must be repository-defined.

## Repository actions required before Phase 1

The owner should initialize Git if this directory is intended to be the repository. Phase 1 should then add `.gitignore`, the framework foundation, a lockfile, and runtime/tooling declarations. Codex will not commit or push.

