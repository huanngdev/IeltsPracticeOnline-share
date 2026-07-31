# Writing Practice Product And Review Plan

## 1. Outcomes

The feature succeeds when:

- a teacher can turn a valid Writing question PDF into a verified draft without
  retyping the tasks;
- a student can complete and safely submit both tasks on desktop or mobile;
- submission creates one durable review item and one teacher notification;
- no score is visible to the student until a teacher releases it;
- a teacher can assess each task against the four IELTS criteria and give
  actionable feedback;
- AI can reduce review time without becoming the examiner or bypassing teacher
  judgment; and
- every access and state transition is authorized, validated, idempotent, and
  auditable.

## 2. IELTS Writing Model

| Module           | Task 1                                                                                      | Task 2                                                                                             |
| ---------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Academic         | Describe, summarize, or explain visual information; minimum 150 words; suggested 20 minutes | Essay responding to a point of view, argument, or problem; minimum 250 words; suggested 40 minutes |
| General Training | Personal, semi-formal, or formal letter; minimum 150 words; suggested 20 minutes            | Essay responding to a point of view, argument, or problem; minimum 250 words; suggested 40 minutes |

Full-practice defaults:

- total timer: 60 minutes;
- exactly two tasks;
- Task 1 weight: `1`;
- Task 2 weight: `2`;
- answers must be connected prose, not notes or bullet points; and
- under-length work is warned about, not blocked from submission.

The platform should not claim to reproduce a certified examiner's official
result. It records a teacher's practice assessment using the official criteria.

## 3. Roles And Permissions

### Student

- Browse and start published Writing practices they can access.
- Read only the student-safe PDF/task payload.
- Save and submit only their own active response.
- View their submitted text and review status after submission.
- View scores and released feedback only after release.

### Teacher

- Create, import, edit, preview, publish, and archive their own practices.
- Receive new-submission notifications for practices they created.
- Review attempts assigned to them.
- Request AI assistance, edit its output, save a draft, and release a review.
- Never access another teacher's unassigned practice or submissions.

### Admin

- Perform teacher actions across all practices.
- Reassign reviews and resolve abandoned queues.
- Inspect audit metadata, but not silently alter a released review.

Server authorization is mandatory on every endpoint. UI route guards are only a
convenience. Missing sessions return `401`; insufficient access returns `403`.

## 4. Teacher Authoring Experience

### 4.1 Creation

Add `Writing` to the existing Create Practice skill choices. The recommended
path is PDF-first:

```text
1. Basics
   Title, Academic/General Training, difficulty, free/paid, 60-minute timer

2. Upload PDF
   Validate and store one PDF; show upload progress and an immediate preview

3. Generate draft
   AI extracts Task 1 and Task 2, task type, instructions, and source pages

4. Verify
   Teacher compares editable task cards with the original PDF

5. Preview and publish
   Teacher previews the student-safe workspace and passes publish validation
```

AI import output should include confidence and warnings, but no answer key.
Low-confidence or missing fields are clearly marked. Regeneration must create a
preview and must not overwrite teacher edits until the teacher confirms it.

For Academic Task 1, charts, tables, maps, processes, and diagrams remain in the
original PDF. The extraction only supplies searchable task metadata and source
page references.

### 4.2 Publish Validation

Block publishing unless:

- a trusted PDF is stored;
- module is Academic or General Training;
- exactly two ordered tasks exist;
- both prompts are non-empty and have valid source page references;
- Task 1 uses minimum 150 words, suggested 20 minutes, and weight 1;
- Task 2 uses minimum 250 words, suggested 40 minutes, and weight 2;
- the total timer is valid; and
- the teacher has confirmed every AI-generated field.

Warn, but do not block, when the title is generic or AI confidence is low.

## 5. Student Attempt Experience

### 5.1 Layout

Desktop:

```text
Top bar: Submit | Saved state | 60:00 timer | Task progress
Left: original PDF
Right: Task 1 / Task 2 tabs, prompt summary, editor, word count
```

Mobile uses `Question PDF` and `Writing` tabs with a persistent Task 1/Task 2
switcher. Textareas need comfortable touch targets, visible focus, and enough
height to compose long responses.

### 5.2 Editing And Saving

- Start or resume one active attempt per student/practice.
- Keep a separate plain-text response for each task.
- Auto-save changed responses after a short debounce and on editor blur.
- Display `Saving`, `Saved`, and `Save failed—retrying` states.
- Count words in the UI and recompute them on the server.
- Warn below 150/250 words, but allow submission.
- Preserve paragraph breaks and normalize line endings; do not silently rewrite
  spelling, grammar, punctuation, or whitespace inside paragraphs.
- Navigating away saves and allows resume. It does not submit.
- Timer expiry submits the last server-accepted text exactly once.
- AI writing/coaching, grammar rewriting, and model answers are unavailable
  during the attempt.

### 5.3 Submission

The confirmation dialog shows:

- word count for each task;
- any empty or under-length task;
- that answers cannot be edited after submission; and
- that a teacher will review the work before a score appears.

On success, show:

```text
Submitted for teacher review
Your answers are saved. Your score and feedback will appear after your teacher
finishes the review. We will notify you here.
```

The pending page may show the student's submitted text and timestamps. It must
not expose score placeholders, AI feedback, rubric selections, or teacher notes.

## 6. Teacher Review Experience

### 6.1 Notification And Queue

Add a notification bell with unread count and a `Writing reviews` destination.
A new submission produces one in-app notification for its assigned reviewer.

Queue filters:

- status: Awaiting review, In review, Released;
- practice;
- assigned reviewer;
- submitted date; and
- student search.

Default sort is oldest awaiting review first. Queue rows show student, practice,
submission time, waiting duration, assignee, and status—not a score before
review.

Opening an awaiting item claims it for the current assigned reviewer using an
atomic state transition. A version check prevents two browser tabs from
overwriting each other.

### 6.2 Review Workspace

Desktop uses three focused regions:

```text
PDF and task prompt | Student response | Rubric and feedback
```

On smaller screens these become tabs. The teacher can switch Task 1/Task 2
without losing draft input.

For each task, capture:

- Task Achievement for Task 1 or Task Response for Task 2;
- Coherence and Cohesion;
- Lexical Resource;
- Grammatical Range and Accuracy;
- strengths;
- priorities for improvement; and
- optional inline annotations tied to response character ranges.

Also capture an overall teacher comment. Private notes are stored separately
and are never included in the student serializer.

### 6.3 Score Calculation

The review UI should calculate, not ask the teacher to manually duplicate,
derived values:

```text
taskBand = mean(the four criterion bands)
calculatedWritingBand = (task1Band + 2 * task2Band) / 3
displayBand = round calculatedWritingBand to the configured half-band rule
```

Criterion inputs are constrained to the rubric's supported range and increment.
The exact rounding policy is a versioned product rule because official public
materials establish Task 2's double weighting but do not fully specify this
practice product's calculation algorithm.

The teacher sees the unrounded calculation and may set a final practice band
override only by providing a reason. The release snapshot records calculated
value, final value, rule version, rubric version, and override reason.

### 6.4 Release

Before release, require:

- all four criterion scores for both tasks;
- final band estimate;
- at least one strength and one improvement priority per task; and
- no unresolved invalid annotation ranges.

Release is an explicit confirmation. It creates an immutable student-facing
snapshot and one student notification. Draft saves never notify the student.

Released reviews are not edited in place. A teacher uses `Reopen review`, enters
a reason, and releases a new version. The student sees the latest version and a
visible `Updated feedback` label; prior releases remain auditable.
While a newer draft is in review, the student keeps access to the last released
snapshot and sees that an update is in progress. Reopening must never make
previously released feedback disappear.

## 7. AI-Assisted Review

AI assistance is optional and begins only after a teacher clicks `Generate
suggestions`. The request may include the task prompt, source pages or approved
extracted context, student response, module, and versioned rubric.

Expected structured output:

- suggested band or narrow range per criterion;
- confidence per suggestion;
- response-grounded evidence for each suggestion;
- strengths and prioritized improvements;
- possible grammar/word-choice annotations with offsets and explanations; and
- warnings for insufficient evidence, off-topic work, or likely copied prompt
  text.

Guardrails:

- Label all output `AI suggestion—not released to student`.
- Do not auto-fill silently; the teacher chooses whether to apply suggestions.
- Never auto-release or notify the student from AI completion.
- Validate structured output with Zod and validate annotation offsets against
  the exact response revision.
- Discard stale output if the response or rubric version has changed.
- Log model, provider, prompt template version, rubric version, latency,
  confidence, and which suggestions the teacher accepted or edited.
- Rate-limit per teacher, use bounded timeouts, redact internal errors, and make
  manual review fully functional when AI or Redis is unavailable.
- Do not describe plagiarism as proven from a model guess. Surface it only as a
  private review flag requiring human verification.

## 8. Notifications

MVP notifications are persistent and in-app:

| Event                                | Recipient            | Destination     | Idempotency key                                    |
| ------------------------------------ | -------------------- | --------------- | -------------------------------------------------- |
| Writing attempt submitted or expired | Assigned teacher     | Review item     | `writing-submitted:{attemptId}`                    |
| Review reassigned                    | New assigned teacher | Review item     | `writing-assigned:{attemptId}:{assignmentVersion}` |
| Review released                      | Student              | Released result | `writing-released:{attemptId}:{reviewVersion}`     |

Notification creation belongs in the same database transaction as the domain
state transition. Unread counts come from the database; clients invalidate the
notification query after transitions. Optional email delivery later consumes an
outbox and must never be the only record of a notification.

## 9. Accessibility And Content Safety

- Every editor and rubric input has a persistent label and described error.
- Status changes use text and `aria-live`, not color alone.
- All PDF-only information needed to understand the task should have an
  accessible teacher-verified text alternative where practical; the original
  PDF remains available for visual data.
- Keyboard users can switch tasks, reach the editor, and complete review forms.
- Do not run spellcheck or browser writing assistance by default in strict exam
  mode; clearly document the chosen behavior for practice mode.
- Treat student essays as private education data. Do not place them in logs,
  analytics payloads, cache keys, or error messages.
- Retention and AI-provider data handling must be documented before production
  AI review is enabled.

## 10. Product Metrics

- PDF import completion and teacher correction rate
- started-to-submitted Writing conversion
- auto-save failure rate
- median and 90th percentile time awaiting review
- median teacher review duration
- percentage of reviews using AI assistance
- teacher acceptance/edit/rejection rate for AI suggestions
- released-review reopen rate
- notification-to-review-open time

Do not rank teachers solely by score or AI agreement; those measures encourage
rubric gaming and do not establish scoring quality.
