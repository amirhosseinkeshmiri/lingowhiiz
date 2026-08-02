# Testing Strategy

The project uses three distinct levels:

- Unit (`npm test`): environment parsing, public error safety, metadata redaction, and request-ID validation. Coverage is collected for foundation configuration and server modules.
- Integration (`npm run test:integration`): health state behavior without inventing unavailable dependencies.
- End-to-end (`npm run test:e2e`): a real browser starts the app and verifies load, Persian `lang`, RTL `dir`, main landmark, health endpoints, readiness, showcase indexing policy, keyboard focus, disabled/loading semantics, reduced motion, 200% zoom usability, automated Axe WCAG checks, and absence of horizontal overflow at 320, 360, 375, 390, 414, 768, 1024, 1280, and 1440 pixels.

Phase 3 additionally verifies every configured public route, real 404 behavior, brand-link naming, desktop/mobile active states, breadcrumbs, footer links, announcement/header/footer layout, mobile focus transfer, Escape close, focus return, inert background content, security headers, and the public shell with Axe at the full viewport matrix.

Playwright starts the development server for isolation. To test the production server manually:

```bash
npm run build
npm run start
curl -i http://127.0.0.1:3000/
curl -i http://127.0.0.1:3000/api/health
curl -i http://127.0.0.1:3000/api/health/ready
```

Testing Library and jsdom validate button activation/disabled/loading behavior, label-description-error association, native checkbox/radio behavior, variants, and alert roles without snapshots. `@axe-core/playwright` is test-only and checks the rendered showcase against WCAG A/AA rules; it does not replace manual keyboard review.

E2E artifacts, coverage, and reports are ignored. CI orchestration, database integration fixtures, authentication journeys, visual regression, assistive-technology testing, load testing, and business-domain coverage are deferred.
