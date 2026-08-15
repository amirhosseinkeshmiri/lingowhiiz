# Product Requirements

## Canonical source and precedence

The canonical public-content and information-architecture source is `docs/sources/lingowhiiz-site-structure.docx`, faithfully extracted in `docs/product-source-lingowhiiz.md`. Apply requirements in this order:

1. Security, privacy, data integrity, accessibility, and deployment safety.
2. Approved master prompt and manually approved phase decisions.
3. Canonical Word source for public information architecture and initial content.
4. Approved owner brand decisions.
5. Reversible engineering assumptions.
6. Explicitly labelled placeholders.

The latest brand decision overrides obsolete source/repository spelling: English **Lingowhiiz**, Persian **لینگوویز**, slogan **Beyond Borders, Beyond Languages**.

## Public content requirements

- Homepage: hero, slogan, placement and registration actions, introductory video, Why Lingowhiiz, courses, placement introduction, verified success evidence, latest articles, optional privacy-reviewed Instagram feed, footer.
- About: story, mission, vision, values, why, commitment, team, teachers, certificates, gallery.
- Organizational services: industry and Business English training, custom team programs, employee assessment/reporting, translation, simultaneous interpreting, negotiation support, hospitality, linguistic support, and international-communication facilitation.
- Courses: Kids, Teens, Adults, Business, IELTS, Private, Online; each detail supports goal, suitable age, books, duration, tuition, instructors, and registration.
- Placement: online placement, speaking booking, writing test, and result.
- Blog: Grammar, Vocabulary, Speaking, IELTS, Kids, Business English, Learning Tips.
- Resources: PDFs, worksheets, vocabulary lists, checklists, listening.
- Events: workshops, free classes, webinars.
- Teachers: photo, biography, certificate, experience, expertise—with evidence.
- Contact: map, Bale, Telegram, Instagram, phone, form—only after verified details.
- Student portal: grades, attendance, certificates.
- Online classroom: class access, files, homework, recordings.
- Legal: Privacy Policy, Terms, Cookies.
- Additional: registration, payment, placement reservation, teacher portal, filters, newsletter, chat.

## Phase mapping

| Requirement                                                                        | Placement                                                                      |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Homepage and final About narrative                                                 | Phase 7; managed later in Phase 13 where appropriate                           |
| Courses/categories/details/filtering, teachers, corporate training discoverability | Phase 8                                                                        |
| Placement authoring                                                                | Phase 9                                                                        |
| Online placement, speaking booking, writing test, results                          | Phase 10, with booking/writing treated as explicit sub-surfaces                |
| Contact form and verified channels                                                 | Phase 11                                                                       |
| Student portal                                                                     | Phase 12                                                                       |
| Blog, FAQ, testimonials                                                            | Phase 13, with publication/privacy controls                                    |
| Resources, events, structured service pages, optional newsletter/Instagram         | Deferred after Phase 13 pending specific content/provider requirements         |
| Legal pages                                                                        | Phase 13 drafting and Phase 15 release/SEO/accessibility review                |
| Payment, teacher portal, online classroom, online chat                             | Dedicated later phase or post-MVP after product/security architecture approval |

The phase order is unchanged. Source items absent from the original roadmap are now recorded rather than prematurely implemented.

## Missing information

No implementation may invent the logo, licensed font, icons, media, video, statistics, evidence, teachers, course facts, contacts, social/map links, articles, resources, events, FAQs, legal advice, providers, or portal/classroom operational details listed as missing in the extraction.

## Phase 7 homepage delivery

Phase 7 implements the canonical homepage themes through a truthful static content layer. It covers audience/course discovery, formats, differentiators, organizational education, translation/interpretation, hospitality, assessment entry, and later-content invitations. Unverified video, metrics, testimonials, instructors, articles, Instagram, branch/contact data, and production logo are omitted or represented by honest non-record states; see `docs/homepage.md`.

## Phase 8 managed catalog delivery

Courses, categories, structured schedules/resources/outcomes/syllabus, instructor profiles/credentials/assignments, the current branch, media references, publication states, SEO, filtering, and pagination are database-backed and owner-managed. Production seed contains only conservative draft reference categories and one incomplete draft branch. Public routes expose published records only. Registration persistence, placement authoring, contact/blog/FAQ CMS, enrollment, payment, portals, classroom, production storage, and production SMS remain later boundaries.

## Phase 9 placement delivery

Phase 9 provides managed draft authoring, exactly four options with one correct answer, skills/difficulty/scores, continuous thresholds, course recommendations, learner/admin previews, immutable publication snapshots, and private administrative review foundations. Starting or resuming attempts, timers, answer persistence, submission, scoring, and learner results belong to Phase 10.

## Phase 10 placement execution

Phase 10 delivers authenticated start/resume, immutable-version delivery, persistent answers, expiration, trusted scoring, skill/level results, course recommendations, focused history, and populated admin review. Learners receive no answer key. Booking, recordings, manual scores, enrollment, and the broader student portal remain later work.

## Phase 11 contact and support delivery

Phase 11 delivers a truthful Persian contact page and a persisted guest/authenticated support workflow with canonical mobile normalization, optional email/published course, source/UTM capture, layered rate-limit/honeypot/deduplication controls, explicit status/priority/assignment, append-only notes and histories, permission-filtered administration/dashboard metrics, and bounded audited CSV export. Direct phone/address/map/Bale/Telegram/Instagram/email/hours remain omitted because no verified values exist. Marketing/newsletter consent, messaging providers, attachments, generic CRM, and student-visible contact history remain deferred.

Phase 12 delivers the first private learner dashboard using the existing owned profile, placement results and authenticated contact relationships. It provides a real-data overview, paginated placement and contact history, canonical secure result links, published result-derived recommendations, a strictly bounded display-name edit, read-only phone identity, responsive account navigation, and session logout. Course enrollment/My Courses, saved courses, payments, grades, attendance, certificates, notifications, and messaging remain deferred until approved domains and policies exist.

## Phase 13 content delivery

Phase 13 delivers persisted Blog, FAQ, and Testimonial management with draft/published/archive states, authorized admin workflows, audit events, public-only queries, deterministic pagination/ordering, safe limited-Markdown articles, canonical metadata, published blog sitemap records, native FAQ disclosure, and bounded homepage integration. No article, FAQ, or testimonial data is seeded because the canonical source supplies no approved records. Resources, Events, public author profiles, ratings/comments, advanced taxonomy, preview tokens, and production media remain deferred. See `docs/phase-13-content-management.md`.

## Phase 15 release-quality contract

Important public pages expose route-correct titles, descriptions, absolute canonicals, Open Graph/Twitter metadata, and only evidence-backed structured data. Filter/search combinations do not create indexable duplicates; private, administrative, authentication, API, design-system, and private placement routes are excluded from indexing and the sitemap. Published database reads may use the existing five-minute data cache, while private/session-aware reads remain uncached. Server Components remain the default, production client JavaScript must not grow without an interaction need, and accessible pagination, landmarks, forms, keyboard/focus behavior, RTL reflow, reduced motion, and responsive media remain release requirements. See `docs/phase-15-performance-seo-accessibility.md`.

## Phase 16 release-candidate contract

The approved owner-supplied logo is served unchanged from `/logo.png` and used through the centralized brand configuration in public, authentication, compact admin, design-system, and evidence-backed structured-data contexts. It is not repurposed into unsupported favicon, touch-icon, or Open Graph variants. Release-candidate verification requires the complete unit, disposable-database integration, responsive browser, security, accessibility, SEO, default production-build/start, migration-replay, idempotent-seed, production-only-install, and dependency-audit gates documented in `docs/phase-16-release-verification.md`. Production migrations and seed remain manual owner operations. Operational provider/platform gaps must remain visible rather than simulated.
