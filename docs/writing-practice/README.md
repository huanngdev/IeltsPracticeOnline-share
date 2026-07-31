# Writing Practice Plan

## Purpose

Add teacher-authored, student-completed, human-reviewed IELTS Writing practices
without weakening the completed Reading and Listening flows.

Writing deliberately differs from the objective skills after submission:

```text
Teacher uploads PDF -> AI extracts tasks -> teacher verifies and publishes
Student writes and submits -> teacher is notified -> teacher reviews
Teacher releases feedback -> student is notified and can see the result
```

A student must not receive a band estimate, criterion score, private teacher
note, or AI suggestion before a teacher explicitly releases the review.

## Plan Documents

- [Product and review experience](./product-plan.md)
- [Technical design](./technical-design.md)
- [Implementation roadmap and verification](./implementation-roadmap.md)

These plans extend `docs/PRD.md` and `docs/manage-practices-plan.md`. When the
older documents conflict with this plan for Writing, this plan is authoritative
for Writing only.

## Decisions Made

1. The MVP supports full IELTS Writing practices with exactly two tasks.
2. Academic and General Training are supported because their Task 1 formats
   differ. Task 2 remains an essay in both modules.
3. The original PDF remains the source of truth. AI produces an editable draft;
   it never publishes content by itself.
4. Writing uses dedicated task responses and human reviews. It does not use
   objective answer keys or automatic correctness.
5. The teacher who created the practice is the default reviewer. An admin may
   view or reassign any review; another teacher may only review work explicitly
   assigned to them.
6. Notifications are persistent in-app records. Email delivery is a later
   integration, not an MVP dependency.
7. AI assistance is teacher-only, on demand, editable, auditable, and never the
   final scorer.
8. A released score is presented as an IELTS practice band estimate, not an
   official IELTS result.

## MVP Boundary

Included:

- PDF upload and AI task extraction
- Academic and General Training Writing
- two long-form student editors with auto-save and word counts
- explicit and timer-expiry submission
- teacher notification and review queue
- four criterion scores per task, overall estimate, and written feedback
- optional teacher-requested AI suggestions
- student notification and result access after teacher release

Deferred:

- single-task practices
- student-facing AI coaching while an attempt is active
- live collaborative editing
- automatic plagiarism decisions
- external email, SMS, or push delivery
- double marking, moderation, and examiner calibration workflows
- handwritten-answer OCR

## Official IELTS Basis

The product rules in these plans use the official IELTS descriptions available
on 20 July 2026:

- Academic Writing has two tasks in 60 minutes. Task 1 requires at least 150
  words, Task 2 requires at least 250 words, and Task 2 contributes twice as
  much as Task 1:
  https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-writing
- General Training uses a letter for Task 1 and an essay for Task 2, with the
  same minimum word counts and weighting:
  https://ielts.org/take-a-test/test-types/ielts-general-training-test/ielts-general-training-format-writing
- The four criteria are Task Achievement/Task Response, Coherence and
  Cohesion, Lexical Resource, and Grammatical Range and Accuracy:
  https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail
- Rubric wording should be versioned from the official Writing band descriptors
  rather than copied into application code:
  https://ielts.org/cdn/ielts-guides/ielts-writing-band-descriptors.pdf

Before implementation, confirm that these sources are still current and record
the descriptor version used by each released review.
