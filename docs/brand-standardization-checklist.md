# Brand Standardization Checklist

Official visible names are **Lingowhiiz** and **لینگوویز**. Technical identifiers are assessed individually rather than mechanically renamed.

| Identifier                         | Current value                                       | Desired value              | Class / ownership                 | Safe now?           | Owner action                                              | Risk and recommendation                                                    |
| ---------------------------------- | --------------------------------------------------- | -------------------------- | --------------------------------- | ------------------- | --------------------------------------------------------- | -------------------------------------------------------------------------- |
| Visible English name               | Lingowhiiz                                          | Lingowhiiz                 | User-facing / repository          | Yes; completed      | No                                                        | Keep centralized in `src/config/brand.ts`                                  |
| Visible Persian name               | لینگوویز                                            | لینگوویز                   | User-facing / repository          | Yes; completed      | No                                                        | Keep centralized and use in Persian sentences                              |
| Private npm package                | `lingowhiiz`                                        | `lingowhiiz`               | Technical / repository            | Yes; completed      | Verify deployment does not key on old package name        | Private/unpublished package; low risk, lockfile updated                    |
| GitHub repository                  | `amirhosseinkeshmiri/lingowhiiz`                    | Already official           | External                          | No change           | None                                                      | Do not rename automatically                                                |
| Git remote                         | `git@github.com:amirhosseinkeshmiri/lingowhiiz.git` | Already official           | External                          | No change           | None                                                      | Infrastructure-sensitive                                                   |
| Local directory                    | `.../work/lingowhiz`                                | Optional `lingowhiiz`      | Technical / owner filesystem      | No                  | Owner may rename after closing tools and updating scripts | Renaming can break workspace references; defer                             |
| PostgreSQL examples/databases      | `lingowhiz_development`, `lingowhiz_test`           | Optional official spelling | Technical / local or external     | No                  | Owner decides during maintenance                          | Renaming can break URLs, roles, automation, or data; cosmetic benefit only |
| PostgreSQL usernames               | Unknown provider/local values                       | No automatic rename        | External                          | No                  | Owner inventories privately                               | Never expose or rename credentials for branding                            |
| Runflare app/database services     | Unknown                                             | Owner decision             | External                          | No                  | Inspect provider panel privately                          | Renaming may break routing, monitoring, or secrets                         |
| Deployment URLs/domains            | Unknown                                             | Owner decision             | External                          | No                  | Confirm before launch                                     | Never infer or replace environment values                                  |
| Prisma migration directory/SQL     | `20260802105254_init_database_foundation`           | Immutable                  | Historical technical / repository | No                  | None                                                      | Never rewrite migration history                                            |
| Database tables/schema             | Brand-neutral identifiers                           | No change                  | Technical / database              | No migration needed | None                                                      | Cosmetic migration would add needless risk                                 |
| Canonical DOCX wording             | Contains historical `Lingowhiz` headings            | Preserve unchanged         | Historical source                 | No                  | None                                                      | Active extraction records official names; checksum protects integrity      |
| Root and singular-path DOCX copies | Byte-identical source copies                        | Canonical plural path      | Documentation                     | Preserve now        | Owner may remove duplicates after canonical commit        | Avoid deleting the only source before canonical tracking                   |

External CI/CD secrets, storage buckets, integration IDs, and service names were not inspected because their values are not repository data. Inventory them privately before any future rename.

## Accepted obsolete-string occurrences

- `.env.example`, `docs/database-design.md`, and `docs/testing.md`: established local database/user examples; technical and retained to avoid implying a database-resource rename.
- `src/config/env.test.ts` and `src/server/database/database-url.test.ts`: disposable technical test database identifiers.
- `docs/repository-audit.md`: historical absolute workspace path from the Phase 0 audit.
- This checklist, `docs/product-source-lingowhiiz.md`, and brand/E2E tests: direct quotations or negative assertions documenting prohibited variants.
- Canonical DOCX: immutable historical source wording.

No accepted occurrence is visible application content. `package.json` and its lockfile use the safely updated private package identifier `lingowhiiz`.
