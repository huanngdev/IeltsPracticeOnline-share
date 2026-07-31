# Writing Practice Implementation Roadmap

## Delivery Strategy

Ship the human-reviewed core before AI review assistance. Each phase must leave
Reading and Listening behavior unchanged and must be independently testable.

## Phase 0: Contracts And Migration Design

Deliverables:

- Finalize the Writing task, response, review, score, annotation, notification,
  and result schemas.
- Decide and document the supported criterion-band increment and calculation
  rounding rule.
- Version the official rubric source and the product calculation rule.
- Write a new Drizzle migration; never edit an applied migration.
- Add `writing` to shared skill unions and safely migrate `readingModule` to the
  domain-wide `testType` name.
- Add state-transition and serializer threat models.

Verification:

- Migration applies to an existing database with Reading/Listening data.
- Migration rollback/recovery procedure is documented and tested in a disposable
  database.
- Existing practice API contract tests still pass.
- Database and Zod constraints reject invalid state combinations and bands.

Exit criterion: the schema can represent an imported Writing practice, two
responses, a pending review, and multiple immutable released review versions.

## Phase 1: Teacher PDF Import And Publishing

Deliverables:

- Add Writing to Create Practice.
- Reuse secure PDF upload and preview.
- Add Writing AI import schema/prompt and confidence-aware preview.
- Build the teacher task verification workspace.
- Add Writing-specific publish validation and student preview.
- Extend managed practice search/filter/badges for Writing.

Focused tests:

- Academic and General Training import fixtures.
- Exactly two tasks, correct defaults, page bounds, and task kinds.
- Invalid model output and timeout leave the saved draft unchanged.
- Teacher ownership and admin override.
- Student preview excludes import metadata and private fields.

Exit criterion: a teacher can publish a verified two-task Writing practice from
a PDF without entering an answer key.

## Phase 2: Student Writing Attempt

Deliverables:

- Add Writing to the student catalog and detail serializer.
- Build the responsive PDF/editor workspace.
- Add a Writing-specific attempt hook/controller.
- Add revision-aware task response auto-save, resume, word count, and error
  recovery.
- Add explicit submit and timer-expiry submit.
- Add the pending-review result state with no score.

Focused tests:

- Student can access only a published/unlocked practice and their own attempt.
- Concurrent starts still produce one active attempt.
- Stale response revisions cannot overwrite newer text.
- Navigation/page hide saves but does not submit.
- Repeated submit and expiry races finalize once.
- Server word count handles whitespace, punctuation, line endings, and Unicode
  predictably.
- After submission, every student API omits score, feedback, AI, and private
  review data.
- Reading/Listening submissions are still graded immediately.

Exit criterion: a student can reliably submit both tasks and sees only
`Awaiting teacher review` afterward.

## Phase 3: Manual Teacher Review And Notifications

Deliverables:

- Add persistent notification storage, unread count, menu, and inbox behavior.
- Create reviewer assignment and the Writing review queue.
- Build rubric inputs, public feedback, private notes, and annotations.
- Add calculation preview, justified override, draft saving, and optimistic
  concurrency.
- Add release, immutable result snapshot, reopen/versioning, and student
  notification.
- Add the released student result page.

Focused tests:

- Submit transaction creates exactly one review assignment and teacher
  notification.
- Only creator/assignee/admin can read or mutate the review.
- Two reviewers/tabs cannot silently overwrite or double-release.
- Incomplete reviews cannot release.
- Release atomically stores the snapshot, band, status, and one student
  notification.
- Student cannot obtain a score one request before release and can obtain it
  immediately after release.
- Private notes and AI fields never appear in student payloads.
- Reopen preserves prior versions and requires a reason.
- Notification read actions are recipient-scoped and idempotent.

Exit criterion: the complete human workflow works with AI disabled.

## Phase 4: Teacher-Only AI Assistance

Deliverables:

- Add the versioned structured AI suggestion contract.
- Add rate limiting, bounded timeouts, safe provider errors, and audit metadata.
- Build generate, compare, selectively apply, and discard interactions.
- Validate evidence and annotation offsets against the requested response
  revision.
- Capture accepted, edited, and rejected suggestion telemetry without storing
  essay text in analytics.

Focused tests:

- Zod rejects malformed bands, evidence, confidence, and offsets.
- A response/rubric revision change marks suggestions stale.
- Provider failure changes no teacher-entered score or feedback.
- AI completion cannot release a review or create a student notification.
- Student routes never expose suggestions, confidence, or model metadata.
- Manual review remains available when AI and Redis are unavailable.

Exit criterion: AI measurably assists the reviewer while every released field
still requires a human release action.

## Phase 5: Analytics, Accessibility, And Rollout

Deliverables:

- Add pending/released Writing metrics without contaminating objective scoring.
- Complete keyboard, screen-reader, focus, contrast, and responsive checks.
- Add queue-age monitoring and an admin view for unassigned/stale reviews.
- Document privacy, retention, AI-provider handling, rubric version, and support
  procedures.
- Roll out behind a server-controlled feature flag: internal teachers, small
  cohort, then general availability.

Verification:

- Pending Writing reviews are excluded from band averages.
- Notification and queue queries meet production latency targets.
- No essay text appears in standard logs, error monitoring, or product analytics.
- Mobile users can upload/verify as teachers and complete/submit as students.
- Feature-flag rollback hides new entry points without corrupting stored work.

Exit criterion: operational owners can detect stuck reviews, support users, and
disable new Writing starts without losing submitted work.

## Required Repository Checks Per Implementation Phase

Run from the repository root:

```sh
bun run check-types
bun run lint
bun run build
git diff --check
```

Also run focused API, scoring, serialization, state-machine, hook, and component
tests added by the phase. If an external AI provider, object store, Redis, or
database is unavailable, report the blocked integration check and still run all
independent checks with local fakes/fixtures.

## End-To-End Acceptance Scenarios

### Happy path

1. Teacher creates an Academic Writing practice and uploads a two-task PDF.
2. AI proposes two tasks; teacher corrects one prompt and confirms both.
3. Teacher previews and publishes.
4. Student completes both tasks; auto-save survives a refresh.
5. Student submits and sees no score.
6. Teacher receives one notification, reviews both tasks, and saves a draft.
7. Teacher optionally requests AI suggestions and applies only selected items.
8. Teacher releases the review.
9. Student receives one notification and sees the released criterion feedback
   and band estimate.

### Security path

1. Another student cannot read the attempt or result.
2. An unassigned teacher cannot read or claim the review.
3. Before release, the owning student cannot discover scores through result,
   profile, practice list, analytics, notification payloads, or cache responses.
4. After release, private notes, raw AI output, and audit metadata remain hidden.

### Reliability path

1. Auto-save retries after a temporary network failure without overwriting a
   newer revision.
2. Timer expiry and a simultaneous submit produce one terminal transition.
3. Retried submission creates one teacher notification.
4. Retried release creates one snapshot version and one student notification.
5. AI timeout leaves the manual review draft untouched.

## Definition Of Done

- All phase acceptance criteria and repository checks pass.
- New and changed endpoints have Zod boundary validation and authorization tests.
- Every schema change has a new migration.
- Reading and Listening regressions are covered and absent.
- A production-like test proves scores are unavailable before release.
- Rubric and calculation versions are visible in stored release metadata.
- Product copy consistently says `practice band estimate`, not `official IELTS
score`.
- Privacy, retention, notification, queue ownership, and AI fallback procedures
  are documented for operators.
