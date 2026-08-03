# Placement test management

## Authoring workflow

An authorized manager creates a mutable `PlacementTest` draft, configures instructions and availability policy, creates active multiple-choice questions, and maintains exactly four ordered options with one correct answer. Every question has a positive integer score, active skill category, difficulty and order. Level rules use inclusive integer ranges and optional ordered published-course recommendations.

The editor supports save, validation, learner preview, authorized answer review, publication, unpublish/inactivate, archive and duplication. Reordering uses keyboard-accessible up/down actions rather than drag-and-drop. Duplication copies only mutable definition data into a new draft; attempts, versions and audits are not copied.

## Immutable publication

Publication is a serializable database transaction. It validates required copy/policy, active questions, four-option/one-answer integrity, positive scores, unique contiguous ordering, complete non-overlapping level coverage, active skills and valid published-course recommendations. It derives the integer maximum score, allocates the next monotonically increasing version number, snapshots the definition/questions/options/skill labels/rules/recommendations, then atomically activates the new version. Failure leaves the prior active version untouched.

Application code exposes no update/delete operation for version-owned rows. Draft edits after publication create no historical mutation; a later publication creates the next version. Attempts always reference one exact version and retain answer/result snapshots so later administrative edits cannot change historical interpretation.

## Preview and answer secrecy

Learner preview is authenticated, private, no-store and noindex. Its explicit delivery DTO contains prompts and neutral options only—never correctness, internal explanation, correct-option identifiers or scoring thresholds. Answer-review preview is a separate protected mode that clearly labels the correct option. No public preview token or attempt is created in Phase 9.

## Attempt and administrative review foundation

Phase 9 creates private routes for the paginated attempt list and opaque attempt detail. Before Phase 10 they show truthful empty states; isolated tests may create fixtures. Filters cover masked user identity, test/version, attempt/review status, level and bounded dates. Detail is structured for masked identity, exact version, timestamps, score/result, skill breakdown, per-question answer review, related attempts and append-only internal notes. Correct answers require explicit review permission. Notes are internal personal educational data and never student-visible.

Automatic correctness and score are server-owned and cannot be adjusted in Phase 9. Review status does not overwrite raw scoring. Future writing/speaking manual scores must use separate fields and audit history. No recording, booking, binary artifact or teacher-scoring workflow exists yet.

## Permissions and export boundary

`placement_tests.view/create/edit/publish` protect authoring and immutable publication. `placement_attempts.view` permits safe list/detail access, while `placement_attempts.review` permits answer/review-status inspection and `placement_attempts.note` permits append-only internal notes. `placement_results.export` remains separate. Content editors and support agents cannot inspect results; the placement-test manager can author, publish and review.

Actual export generation is deferred. Its future service must cap rows, use masked phones by default, neutralize spreadsheet formula prefixes, avoid persistent files/public URLs, audit requests and exclude OTP/session/SMS data.

Phase 10 now populates this foundation from real immutable-version attempts. Automatic scores remain non-adjustable, review transitions are restricted, and notes remain append-only. Learner results/history expose neither notes nor the answer key; see `docs/placement-test-attempts.md`.

## Seed, migration, cache and Phase 10

Production seed adds only stable Grammar, Vocabulary, Reading, Listening, Writing, Speaking and General Communication skill keys plus synchronized permissions/role mappings. It uses create-only upserts and never creates tests, questions, correct answers, attempts, results, notes or users.

Deploy `add_placement_test_authoring_and_review_foundation` manually after backup and migration review. Run migration status, deploy, run the idempotent seed twice, and verify all placement-content/attempt/result counts remain zero. Admin authoring/review and previews are private/no-store. Publishing invalidates the public placement introduction; Phase 10 owns attempt-specific private delivery, persistence, timers, submission, scoring and user results.
