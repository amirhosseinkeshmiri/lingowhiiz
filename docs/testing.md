# Testing Strategy

Phase 1 uses three distinct levels:

- Unit (`npm test`): environment parsing, public error safety, metadata redaction, and request-ID validation. Coverage is collected for foundation configuration and server modules.
- Integration (`npm run test:integration`): health state behavior without inventing unavailable dependencies.
- End-to-end (`npm run test:e2e`): a real browser starts the app and verifies load, Persian `lang`, RTL `dir`, main landmark, health endpoints, readiness, and absence of horizontal overflow at 320, 375, 768, and 1280 pixels.

Playwright starts the development server for isolation. To test the production server manually:

```bash
npm run build
npm run start
curl -i http://127.0.0.1:3000/
curl -i http://127.0.0.1:3000/api/health
curl -i http://127.0.0.1:3000/api/health/ready
```

Component testing support is installed through Testing Library and jsdom but no artificial component test is added. Later phases add component tests when reusable interactive components exist.

E2E artifacts, coverage, and reports are ignored. CI orchestration, database integration fixtures, authentication journeys, visual regression, comprehensive accessibility auditing, load testing, and business-domain coverage are deferred.
