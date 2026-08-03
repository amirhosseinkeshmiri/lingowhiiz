# Architecture Recommendation, Risks, and Roadmap

## Recommended architecture

Use a single modular Next.js App Router application with strict TypeScript. A modular monolith is appropriate: it minimizes deployment and transactional complexity while keeping domain boundaries explicit enough to extract later. PostgreSQL is the system of record and Prisma is the default ORM, subject to version/runtime confirmation in Phase 1. Zod validates trust boundaries. Tailwind and project-owned accessible primitives implement the tokenized RTL system. The canonical public source is `docs/sources/lingowhiiz-site-structure.docx`; it supplements but cannot override approved safety or phase decisions.

Organize by business domain (`auth`, `users`, `authorization`, `courses`, `instructors`, `branches`, `placement`, `contacts`, `content`, `media`, `audit`, `settings`) with shared platform services for configuration, errors, logging, database access, and adapters. Presentation calls application services; domain rules remain independent of React and vendors; repositories/adapters own persistence and external integrations.

Public content should prefer server rendering and explicit revalidation. Authenticated/admin responses are dynamic and private. Route handlers expose HTTP boundaries; server actions are used only where their request/authorization semantics remain clear. Structured logs carry correlation IDs and redact personal/secrets by default.

External SMS, storage, rate limiting, analytics, and error reporting use injected interfaces. Development adapters are guarded by validated environment mode and must not activate in production.

## Architecture alternatives

- **Microservices:** rejected initially because domain scale and operational needs do not justify distributed transactions, multiple deploys, or network failure modes.
- **Separate frontend/API applications:** deferred; it duplicates contracts and deployment surface before another client requires it.
- **Static site plus admin SaaS:** rejected because secure OTP, placement attempts, scoring integrity, RBAC, contacts, and audit workflows require cohesive server-side behavior.
- **Unstructured CMS/page builder:** rejected in favor of typed structured content and safer rendering.

## Database domain outline

- **Identity and access:** User, profile, canonical phone, session, OTP challenge, SMS delivery, role, permission, join tables.
- **Learning catalog:** course, category, schedule, instructor, course-instructor relation, branch, enrollment/saved-course readiness, media relations.
- **Placement:** mutable test draft, immutable published version, versioned questions/options/thresholds, attempt, answer, result, course recommendation. Attempts reference immutable versions; scoring occurs transactionally on the server.
- **Support:** contact submission, assignment/history, internal note, status transition, consent/source metadata.
- **Content:** structured homepage/settings, FAQ, testimonial, blog post/category/tag, announcement, media asset.
- **Governance:** audit log, feature settings, safe export events, delivery/operational records.

Important query-driven indexes include canonical phone; course slug and publication/mode/start; test status; attempt user/status/time; contact status/assignee/time; blog slug/publication; and audit entity/time. Exact constraints and deletion behavior belong in the Phase 4 database design before schema implementation.

## Security risk register

| Risk | Impact | Initial control / owning phase |
| --- | --- | --- |
| OTP brute force, enumeration, or SMS spend abuse | Account compromise / cost | Hashed single-use challenges, layered rate limits, generic errors, delivery adapter; Phase 5 |
| Session theft or fixation | Account takeover | HttpOnly secure cookies, rotation, expiry, server invalidation; Phase 5 |
| Broken admin authorization / IDOR | Sensitive data exposure | Central permission checks at every server boundary and ownership checks; Phase 6 onward |
| Placement answer leakage or client score tampering | Invalid results | Never serialize correct answers; transactional server scoring; Phases 9–10 |
| Published-test mutation | Historical result corruption | Immutable published versions referenced by attempts; Phases 9–10 |
| Contact/test personal-data leakage | Privacy harm | Least privilege, private caching, log redaction, protected exports; Phases 11/14 |
| XSS through managed content | Session/data compromise | Structured content, sanitization, CSP, output escaping; Phases 13–14 |
| Rate limiting based on spoofed proxy headers | Abuse bypass | Explicit trusted-proxy configuration verified on Runflare; Phases 14/17 |
| Unsafe uploads / ephemeral storage | Malware or data loss | Validated object-storage adapter, type/size checks, no executable content; later media work |
| Misconfigured development adapters in production | Secret/auth compromise | Environment schema and fail-closed provider factory; Phases 1/5 |
| Migration failure or destructive schema change | Outage/data loss | Expand/contract discipline, rehearsal, documented rollback; Phases 4/17/18 |
| Dependency or supply-chain vulnerability | Compromise/outage | Lockfile, minimal dependencies, audit and upgrade policy; Phases 1/14 |

## Phase gates

The supplied 19-phase order is retained. Each phase begins only after the owner confirms a manual commit of the preceding phase.

0. **Audit:** repository/assets/requirements, UX and market patterns, gaps, risks, architecture, roadmap.
1. **Foundation:** Next.js/tooling, strict configuration, environment validation, errors/logging, health, baseline tests/build.
2. **Design system:** Image 1 palette when available, typography, tokens, primitives, RTL/mobile/accessibility showcase.
3. **Public shell:** layout, navigation, footer, boundaries, breadcrumbs, 404/error states.
4. **Database:** PostgreSQL/Prisma, documented normalized core schema, migrations, seeds, indexes.
5. **Authentication:** Iranian-phone normalization, secure OTP/SMS adapters, sessions, abuse controls, tests.
6. **Authorization/admin shell:** RBAC permissions, bootstrap, audit foundation, responsive protected admin layout.
7. **Homepage:** content-driven conversion sections, meaningful motion, responsive/SEO delivery.
8. **Catalog:** courses, instructors, branches, real filtering/search/pagination, protected management.
9. **Placement authoring:** immutable publication model, four-option validation, thresholds, preview/audit.
10. **Placement experience:** persisted attempts, safe delivery, server scoring, protected results/recommendations.
11. **Contact/support:** protected persisted workflow, spam defenses, assignment/history/notes/export controls.
12. **Student dashboard:** owned profile, attempts/results, relevant recommendations and support history.
13. **Managed content:** blog, FAQ, testimonials, settings, safe rich content and SEO.
14. **Security hardening:** cross-domain threat review, headers/CSP, redaction, dependencies, privacy.
15. **Performance/SEO/accessibility:** measured audits, optimization, crawl controls, structured data.
16. **Complete tests:** critical unit/integration/E2E journeys, abuse and authorization cases.
17. **Runflare preparation:** runtime/build/start/migrations/proxy/health/logging/storage and release checklist.
18. **Release candidate:** full QA, migration rehearsal, documentation, limitations, rollback readiness.

### Canonical-source additions

- Phase 7: source homepage hierarchy and final About narrative, without unverified media/statistics.
- Phase 8: named course categories/details, filtering, teacher profiles, and corporate training discovery.
- Phases 9–10: online placement, speaking booking, writing test, and result surfaces.
- Phase 11: verified contact channels and form.
- Phase 12: grades, attendance, and certificate expectations.
- Phase 13: blog taxonomy, FAQ, resources, events, service content, and privacy-reviewed newsletter/Instagram decisions.
- Phases 13/15: legal drafting and release verification.
- Dedicated later phase or post-MVP: teacher portal, online classroom, payment, and chat.

## Phase 0 exit criteria

Phase 0 is documentation-only. Phase 1 must not start until the owner initializes Git if desired, manually commits these artifacts, confirms that commit, and ideally supplies Image 1 plus any intended UI/UX reference. Missing design inputs do not block Phase 1; they do affect the fidelity of Phase 2.
