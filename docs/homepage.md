# Public Homepage

## Architecture and source mapping

Phase 7 replaces the technical root placeholder with a Persian-first, server-rendered homepage derived from the canonical DOCX and `docs/product-source-lingowhiiz.md`. The order is: hero, audience summary, course categories, learning formats, differentiators, corporate/international services, placement invitation, learning journey, instructor standard, qualitative trust commitments, contact/branch invitation, editorial invitation, FAQ invitation, and final CTA.

The hero and placement sections serve assessment conversion; course and format sections serve discovery; corporate services preserve the source's business, translation, interpretation, hospitality, and international-communication scope; the final sections provide truthful routes for consultation and future managed content.

Core content lives as typed data in `src/features/homepage/content`. Phase 13 adds two bounded public-cache queries for the latest three published articles and up to six published testimonials; the route renders dynamically so compilation never requires a database. All homepage content is rendered by Server Components. The existing header navigation remains the only public-shell Client Component.

## Truthful content decisions

No approved production logo, hero/video media, instructor profiles, branch details, contact details, statistics, testimonials, articles, Instagram account, or FAQ answers exist. Consequently:

- The accessible text brand remains in the header and footer. The historical documentation JPEG is not deployed.
- A CSS-only language motif provides stable hero visual interest without image payload, video controls, or third-party assets.
- Instructor quality is described as an educational standard; no fictional person appears.
- Qualitative commitments replace the source's example statistics.
- Testimonials remain omitted when no approved record is published; when records exist, a semantic quotation section renders only persisted attribution.
- The Blog section renders the latest three published records or its honest empty state. FAQ remains an invitation to the managed public FAQ page.
- Branch/contact content contains no location, phone, map, or booking claim.

The component boundary allows approved media and managed Phase 13 content to replace these states later.

## CTA and route mapping

- Assessment: `/placement-test`
- Course discovery: `/courses`, `/online-courses`, `/in-person-courses`
- Instructor preview: `/instructors`
- Organizational consultation: `/contact`
- Branch information: `/branches`
- Editorial and FAQ invitations: `/blog`, `/faq`
- Existing shell authentication: `/login` or `/account` according to its established session behavior

Every link targets an existing route. Category-detail and registration links are intentionally absent until their owning phases.

## Design, accessibility, and performance

The official navy and yellow tokens provide hierarchy, with yellow reserved for emphasis and conversion. Fluid Persian typography, logical properties, grid breakpoints, and bounded motifs support 320–1440px widths and 200% zoom. Motion is limited to small card feedback and collapses under reduced-motion preferences.

The page has one H1, ordered section headings, landmarks inherited from the public shell, mixed-direction slogan isolation, visible focus, native links, no fake controls, and no nested interactions. The CSS hero is the LCP region; it has no image, external font, third-party script, client hydration, or layout-shifting media.

## SEO and structured data

Homepage metadata provides a Persian title and description, canonical URL from validated `APP_URL`, Open Graph data, Twitter summary metadata, and `fa_IR`. Conservative `EducationalOrganization` JSON-LD includes only names, URL, and description. Logo, address, telephone, social profiles, founder, ratings, FAQ, and Course schema are omitted until verified data exists.

## Phase boundary

Phase 8 owns real catalog, course detail, instructor, branch, and catalog-media data. Phase 13 owns managed articles, FAQ, and testimonial publication, including the bounded homepage integrations described above. Core homepage copy remains the Phase 7 source-backed layer. Verified metrics, social integration, Resources, Events, and production SMS remain deferred.
