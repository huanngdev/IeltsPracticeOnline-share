# Writing Practice Technical Design

## 1. Fit With The Current Repository

The current implementation already provides:

- `practice`, `practice_section`, `practice_attempt`, and PDF asset tables;
- teacher/admin role access and teacher-owned practices;
- PDF upload through UploadThing with trusted-host validation;
- AI import with structured validation, rate limits, and timeouts;
- student attempt start, debounced answer saving, expiry, and submission;
- TanStack Query server state and focused web hooks; and
- immutable result snapshots for objective grading.

Writing should reuse those capabilities but must not call the objective
`gradeAndFinalizeAttempt` path. It has no answer key and its result is pending
until a teacher releases a review.

## 2. Domain Model

### 2.1 Existing tables to extend

`practice`

- Add `writing` to `practice_skill` in a new migration.
- Introduce `testType: academic | general_training` as the shared module field.
  Migrate the current `readingModule` value and update Reading to use the shared
  name. Do not overload a field named `readingModule` for Writing.
- Keep the PDF asset relationship, timer, ownership, status, pricing, and cache
  invalidation behavior.

`practice_attempt`

- Keep attempt lifecycle status (`in_progress | submitted | expired`) separate
  from review lifecycle.
- Add nullable `reviewStatus`:
  `awaiting_review | in_review | released` for Writing; it remains null for
  automatically graded skills.
- Add `assignedReviewerId`, defaulted from `practice.createdBy` on Writing
  submission.
- Use `resultSnapshot` only when a review is released.
- Do not set `rawScore` for Writing. Set `bandScore` only on release.

This separation prevents existing Reading/Listening meanings of `submitted`
from changing and avoids status combinations such as `under_review` becoming an
attempt lifecycle state.

### 2.2 New tables

```text
writing_task
  id text primary key
  practice_id text references practice on delete cascade
  task_number integer                 -- 1 or 2
  task_kind enum                      -- academic_visual | general_letter | essay
  prompt text
  instructions text
  minimum_words integer               -- 150 or 250
  suggested_minutes integer           -- 20 or 40
  score_weight integer                -- 1 or 2
  source_pages jsonb                  -- ordered positive page numbers
  ai_confirmed_at timestamp nullable
  created_at, updated_at
  unique(practice_id, task_number)

writing_response
  id text primary key
  attempt_id text references practice_attempt on delete cascade
  task_id text references writing_task on delete restrict
  content text
  word_count integer
  revision integer                    -- optimistic concurrency
  created_at, updated_at
  unique(attempt_id, task_id)

writing_review
  id text primary key
  attempt_id text references practice_attempt on delete cascade
  reviewer_id text references user on delete restrict
  status enum                         -- draft | released | superseded
  version integer
  response_revision_snapshot jsonb
  calculated_band text nullable
  final_band text nullable
  calculation_rule_version text
  rubric_version text
  overall_feedback text
  private_note text
  override_reason text nullable
  released_at timestamp nullable
  created_at, updated_at
  unique(attempt_id, version)

writing_task_review
  id text primary key
  review_id text references writing_review on delete cascade
  task_id text references writing_task on delete restrict
  task_achievement_or_response text
  coherence_and_cohesion text
  lexical_resource text
  grammatical_range_and_accuracy text
  calculated_task_band text
  strengths text
  improvement_priorities text
  annotations jsonb
  created_at, updated_at
  unique(review_id, task_id)

notification
  id text primary key
  recipient_user_id text references user on delete cascade
  type text
  entity_type text
  entity_id text
  payload jsonb
  idempotency_key text unique
  read_at timestamp nullable
  created_at timestamp
  index(recipient_user_id, read_at, created_at)
```

Store band values as constrained decimal strings, matching the existing
`bandScore` convention and avoiding floating-point equality errors. Zod and
database checks must enforce the supported range and increments.

`annotations` may be JSONB in the MVP because it is always loaded with one task
review and is not independently queried. Its schema includes `startOffset`,
`endOffset`, `category`, `message`, `replacement`, and `source` (`teacher | ai`).

### 2.3 Released snapshot

On release, write a versioned, student-safe JSON snapshot to
`practice_attempt.result_snapshot`. It includes:

- practice/task titles and prompt summaries;
- exact submitted responses and word counts;
- public criterion scores and task bands;
- final overall band estimate and calculation metadata;
- public feedback and annotations; and
- reviewer release timestamp and review version.

It excludes private notes, AI raw output, confidence, internal flags, model
metadata, assignment history, and unreleased drafts. Historical results then
remain stable if prompts or rubrics are later edited.

## 3. State Machines

### Attempt and review

```text
in_progress
  | explicit submit
  | timer expiry
  v
submitted/expired + awaiting_review
  | assigned reviewer atomically claims
  v
submitted/expired + in_review
  | teacher releases complete review
  v
submitted/expired + released + resultSnapshot
```

Reopening does not delete the released review. It creates the next draft review
version, moves `reviewStatus` to `in_review`, and preserves the last released
snapshot and `bandScore` until the new version is released. Result availability
is therefore based on the presence of a released snapshot, not only the current
workflow status.

### Required invariants

- Only Writing attempts may have non-null `reviewStatus`.
- A Writing attempt cannot have `bandScore` until at least one released review
  version and its student-safe snapshot exist.
- A released Writing attempt has a valid student-safe snapshot.
- Responses cannot change after the terminal attempt transition.
- Only one mutable draft review exists per attempt.
- Submission, notification creation, and reviewer assignment commit together.
- Release, snapshot creation, band update, and student notification commit
  together.

Enforce invariants in services and add database constraints where PostgreSQL can
express them safely.

## 4. API Contracts

All params, queries, and bodies are parsed with Zod at route boundaries. State
transitions live in services and use transactions. Routes translate known
domain conflicts to `409` and do not leak internal errors.

### 4.1 Teacher authoring

```text
POST /api/practices
  Existing endpoint accepts skill=writing and testType.

POST /api/practices/:practiceId/writing/pdf-import
  Preview AI extraction from the saved trusted PDF.

GET /api/practices/:practiceId/writing/content
  Teacher edit serializer: tasks, source, import metadata, validation.

PUT /api/practices/:practiceId/writing/content
  Replace verified draft tasks using a transaction.

PATCH /api/practices/:practiceId
  Existing settings path; publishing invokes Writing validation.
```

Every route requires teacher/admin access plus creator scope, except an admin
may act globally. Reuse the current UploadThing allowlist and AI rate limiter.

### 4.2 Student attempt

```text
GET  /api/student/practices/:practiceId
POST /api/student/practices/:practiceId/attempts/start
PUT  /api/student/practice-attempts/:attemptId/writing-responses/:taskId
POST /api/student/practice-attempts/:attemptId/submit
GET  /api/student/practice-attempts/:attemptId/result
```

The dedicated response endpoint accepts:

```ts
{
  content: string // normalized plain text, bounded length
  expectedRevision: number
}
```

It returns the new revision, server word count, and `savedAt`. A stale revision
returns `409` with current revision metadata; it never blindly overwrites newer
work.

Student serializers by state:

- Active: PDF, safe task metadata, own draft responses, timer. No review data.
- Awaiting/in review: submitted responses and status only.
- Released: immutable result snapshot only.

The existing result endpoint returns `200` with a discriminated status payload
for pending Writing reviews, rather than treating pending human work as an
exception. Reading and Listening result contracts remain unchanged.

### 4.3 Review queue

```text
GET   /api/writing/reviews
GET   /api/writing/reviews/:attemptId
POST  /api/writing/reviews/:attemptId/claim
PUT   /api/writing/reviews/:attemptId/draft
POST  /api/writing/reviews/:attemptId/ai-suggestions
POST  /api/writing/reviews/:attemptId/release
POST  /api/writing/reviews/:attemptId/reopen
PATCH /api/writing/reviews/:attemptId/assignment   -- admin, or defined policy
```

Claim, save, release, and reopen accept `expectedVersion`. Ownership checks join
through attempt, practice, assignment, and user role; never trust an assignee or
practice ID supplied only by the client.

### 4.4 Notifications

```text
GET   /api/notifications?cursor=&unread=
GET   /api/notifications/unread-count
PATCH /api/notifications/:notificationId/read
POST  /api/notifications/read-all
```

Queries are recipient-scoped. Use cursor pagination ordered by
`createdAt DESC, id DESC` so new arrivals do not shift pages.

## 5. Service Boundaries

Recommended API modules:

```text
modules/writing/
  writing.schema.ts
  writing.routes.ts
  writing.service.ts
  writing-import.ai.ts
  writing-review.service.ts
  writing-scoring.ts
  writing-serializers.ts

modules/notifications/
  notifications.schema.ts
  notifications.routes.ts
  notifications.service.ts
```

Keep generic practice listing/start orchestration in the practices module, then
delegate by skill. Do not continue growing one monolithic grading function.

Database writes, review state transitions, snapshot creation, notification
insertion, and cache invalidation belong in services. AI provider code receives
an explicit safe input object and does not query arbitrary database records.

## 6. Frontend Architecture

Use existing components and shadcn primitives, following repository boundaries:

```text
apps/web/src/hooks/
  use-writing-practice-workspace.ts
  use-take-writing-practice.ts
  use-writing-review-queue.ts
  use-writing-review.ts
  use-notifications.ts

apps/web/src/components/dashboard/
  practice-detail/writing-practice-workspace.tsx
  student-practices/take-writing-practice-workspace.tsx
  writing-reviews/writing-review-queue.tsx
  writing-reviews/writing-review-workspace.tsx
  notifications/notification-menu.tsx
```

- Components primarily render UI.
- Hooks own queries, mutations, debouncing, timers, navigation blocking, and
  form orchestration.
- TanStack Query owns all server data with stable query-key factories.
- Zustand may hold only ephemeral cross-component UI state, not responses,
  review queues, notifications, or released results.
- Successful submission invalidates practice list, attempt detail, teacher
  queue, and notifications as applicable.
- Successful release invalidates review detail/list, student result/history,
  practice analytics, profile, and both users' notifications as applicable.

Create a Writing-specific attempt controller. The current objective attempt
controller's answer length and page-hide submission behavior are inappropriate
for essays. Page hide should attempt a save, not submit.

## 7. AI Review Contract

Use a strict schema such as:

```ts
type WritingAiSuggestion = {
  responseRevision: number
  rubricVersion: string
  criteria: Array<{
    criterion: 'task' | 'coherence' | 'lexical' | 'grammar'
    suggestedBand: string
    confidence: number
    evidence: string[]
    rationale: string
  }>
  strengths: string[]
  improvements: string[]
  annotations: Array<{
    startOffset: number
    endOffset: number
    category: string
    message: string
    replacement?: string
  }>
  warnings: string[]
}
```

Do not include a final overall score in the AI contract for the MVP; derive a
preview from criterion suggestions and keep it visually secondary. Store raw
AI output separately from the released snapshot with a retention policy.

If the provider times out, returns invalid data, or is unavailable, return a
recoverable error and leave all teacher draft fields unchanged.

## 8. Security, Privacy, And Reliability

- Apply exact origin/CSRF checks to every mutation.
- Validate UploadThing key/URL identity and PDF type/size server-side.
- Bound PDF processing, response length, feedback length, annotation count, and
  all network timeouts.
- Never log essay content, teacher private notes, full AI prompts, or raw model
  output in normal application logs.
- Keep answer and review cache keys versioned; invalidate after every mutation.
- Use Redis only for shared rate limits and finite-TTL caches. The manual review
  path remains functional without Redis locally.
- Do not cache mutable essay responses in shared Redis. Database is the source
  of truth.
- Use idempotency keys for notification events and transactional state checks
  for submit/release retries.
- Audit reviewer assignment, claim, release, reopen, override, and AI usage with
  actor and timestamp.
- Define production retention/deletion behavior for essays and AI artifacts
  before launch.

## 9. Analytics Rules

- Attempts without a released review count as submissions but never as scored
  results and are excluded from average band and score distributions.
- A reopened attempt keeps its last released contribution until the replacement
  version is released.
- Released Writing attempts use final released band, not AI suggestion.
- A new released review version replaces the current aggregate contribution but
  preserves historical audit data.
- Practice completion rate treats explicit submission and timer expiry as
  terminal attempts; report them separately when useful.
