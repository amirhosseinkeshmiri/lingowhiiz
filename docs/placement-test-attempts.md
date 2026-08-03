# Placement-test attempts — Phase 10 design

## Lifecycle and ownership

Only an authenticated session user may start or access an attempt. The public introduction selects tests by an explicit slug and lists every currently active published test, avoiding an ambiguous implicit default. Starting is serialized with a PostgreSQL advisory lock on user and test. A valid active attempt is resumed; an expired one is atomically expired before eligibility is recalculated. Completed, review-pending, expired, and abandoned attempts are terminal for learner writes.

The centralized transition map permits `STARTED → IN_PROGRESS`, active states to `EXPIRED`, `IN_PROGRESS → SUBMITTED`, and `SUBMITTED → COMPLETED|REVIEW_PENDING`. Submission performs the submitted and final transitions inside one transaction. Duplicate submission returns the existing result. Explicit learner abandonment is deferred: expiration is the defined terminal behavior, avoiding an unclear retake-policy bypass.

## Schema gap and focused migration

Phase 9 lacks persisted delivery order, a compound proof that each answer question belongs to the attempt version, a single-active-attempt database rule, a resume position, and an expiration index. Phase 10 therefore adds only:

- `PlacementAttempt.currentQuestionOrder`;
- compound `(id, testVersionId)` integrity on attempts;
- `PlacementAttemptAnswer.testVersionId`, `displayOrder`, and JSON option-ID order;
- compound answer-to-attempt-version and answer-to-question-version foreign keys;
- one active attempt per user/test partial unique index;
- active-expiration and user/status indexes plus score/timestamp checks.

The migration is additive but the required answer-version field assumes the Phase 9 production contract that no real attempt rows exist before Phase 10. Operators must verify that precondition before deployment. No automatic migration or production operation is allowed.

## Ordering, persistence, and expiration

Cryptographic Fisher–Yates ordering is generated once at attempt creation. One answer shell is created per immutable version question and stores question display order and ordered option UUIDs. With randomization disabled, snapshot sort order is preserved. Answers are upserted only by changing the selected option and snapshots; ordering is never regenerated.

`expiresAt` is calculated once from server time and the immutable version time limit. Every read, answer, and submit path evaluates it using server time. The browser countdown is presentational and periodically reconciles with the server deadline. Answers persist incrementally, while `lastActivityAt` and `currentQuestionOrder` support resume.

## Trusted submission and scoring

Submission locks the attempt, reloads its exact immutable version and answer shells, and derives correctness exclusively from version option snapshots. Single-choice scoring awards the full positive integer question weight for a correct selection and zero for incorrect or unanswered questions. It verifies the derived maximum against the published version, aggregates counts and scores by snapshotted skill, requires exactly one inclusive level rule, snapshots level text and course recommendations, creates one result and its skill rows, updates answer result fields, and finalizes the attempt atomically.

Speaking/writing flags produce `REVIEW_PENDING` with a provisional automatic score. They do not fabricate manual scores. Review status and private notes remain administrative and never change automatic scoring.

## Learner and recommendation policy

The learner receives allowlisted DTOs only. The introduction, attempt, save, review, result, and history payloads never contain correct options, correctness, explanations, weights, thresholds, internal notes, or arbitrary version IDs. The Phase 10 learner answer-review policy is **no answer-key review**. Administrators with `placement_attempts.review` retain protected question-level review.

Recommendation IDs, titles, and slugs are snapshotted at scoring. Results link only courses still published; archived courses retain their historical label without a broken link. Recommendations never enroll a learner or promise an outcome.

## Retakes, privacy, cache, audit, and operations

Attempt limits count all non-abandoned attempts; cooldown is measured from the latest terminal timestamp. An active attempt always resumes. Start, answer, retrieval, and submit use authenticated-user rate-limit keys; the current in-memory limiter remains single-process and must be replaced before horizontal scaling.

Attempt, result, history, API, and admin responses are private/no-store and noindex where applicable. No answer content, phone number, score, note content, OTP, token, or correctness is logged. Audit events contain bounded IDs, status, and counts for start, resume, expiration, submission/result, and administrative review operations. Placement records are personal educational records; account deletion/retention automation remains deferred and must preserve auditable result integrity or use an approved anonymization process.

Phase 11 contact work and all enrollment, payment, classroom, teacher-portal, full student-dashboard, production SMS, production storage, and distributed-rate-limit functionality remain outside Phase 10.
