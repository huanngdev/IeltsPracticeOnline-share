# Manage Practices Product Plan

## Purpose

Build a teacher-facing **Manage Practices** area where teachers can create, edit, preview, publish, and analyze IELTS Reading and Listening practices. The authoring flow should make it easy for a teacher with limited technical confidence to produce a complete practice: passages or audio, sections, questions, correct answers, answer locations, and student review explanations.

This plan extends the existing PRD rather than replacing it. The PRD already defines the core model: `Paper -> Section -> Question`, server-side answer keys, hidden explanations before submission, and review metadata.

## Research Summary

Official IELTS structure should drive the product model:

- IELTS has four sections, but this product should continue focusing on Reading and Listening first. IELTS Academic lists Listening at about 30 minutes and Reading at 60 minutes.
- IELTS Listening has four parts, 10 questions each, and 40 questions total. The information in the recording appears in question order. In the real test, recordings are heard once only, but this app can allow replay in student review after submission.
- IELTS Reading has 40 questions in 60 minutes and uses varied question types. The official pages describe types such as multiple choice, True/False/Not Given, Yes/No/Not Given, matching information, matching headings, matching features, matching sentence endings, sentence completion, summary/note/table/flow-chart completion, diagram label completion, and short-answer questions.
- British Council's Listening format lists common task types: multiple choice, matching, plan/map/diagram labelling, form/note/table/flow-chart/summary completion, and sentence completion.

Sources:

- IELTS Academic test format: https://ielts.org/take-a-test/test-types/ielts-academic-test
- IELTS Academic Reading format: https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-reading
- IELTS Academic Listening format: https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-listening
- British Council IELTS test format: https://takeielts.britishcouncil.org/take-ielts/test-format

## Product Principles

1. Teachers should create a usable practice without understanding the database model.
2. The editor should be structured around the IELTS paper shape, not generic forms.
3. Answer keys and teacher notes are authoring data, never exposed to students before the correct review moment.
4. Review content should teach, not just mark. Every question can explain the correct answer, where it came from, and what mistake to avoid.
5. Listening review should be generous after submission: students can replay audio and read the full transcript under the player. Transcript-to-timestamp matching is explicitly out of scope for now.
6. Real exam mode should stay strict, but review mode can be learning-focused.

## Roles And Permissions

Current database prerequisite:

- `packages/db/src/schema.ts` currently defines `user_role` as `student | admin`.
- The dashboard code already checks for `teacher` in some places.
- Before implementing Manage Practices, add `teacher` to the database enum and migrate existing role checks to a shared permission helper.

Recommended permissions:

- `student`: browse published practices, start attempts, review own submitted attempts.
- `teacher`: create and manage own practices, view attempts for own practices, publish/archive own drafts.
- `admin`: all teacher abilities plus manage all practices and users.

API rules:

- All `/api/practices/manage/*` routes require `teacher` or `admin`.
- Teacher access is creator-scoped.
- Admin access can span all practices.
- Public/student practice APIs must never return `answerKey`, `acceptedAnswers`, `explanation`, `answerLocation`, `evidenceQuote`, `commonMistake`, or `teacherTip` before submission.

## Navigation

Sidebar routes:

- `Practices` -> `/dashboard/practices`
- `Profile` -> `/dashboard/profile`
- Teacher section:
  - `Manage Students` -> `/dashboard/manage-students`
  - `Manage Practices` -> `/dashboard/manage-practices`

Breadcrumb examples:

- `Dashboard / Manage Practices`
- `Dashboard / Manage Practices / Create`
- `Dashboard / Manage Practices / Practice Title / Editor`
- `Dashboard / Manage Practices / Practice Title / Preview`

## Teacher Experience

### Main Manage Practices Page

Goal: help teachers find and operate on existing practices quickly.

Layout:

```text
Header: Manage Practices                         [Create practice]
Subtext: Draft, preview, and publish IELTS Reading and Listening practices.

Toolbar:
[Search title/description] [Skill: All/Reading/Listening] [Status] [Difficulty]

Table:
Title | Skill | Status | Questions | Attempts | Updated | Actions
```

Table behavior:

- Debounced search at 300 ms.
- Filters are reflected in TanStack Router search params.
- Pagination defaults to 10 or 20 rows.
- Actions are compact: edit, preview, duplicate, archive. Destructive actions require confirmation.
- Empty state says: `Create your first practice` with a primary action.

Do not put the whole page in one card. Use an unframed header, a toolbar surface, and a bordered table surface like the students page.

### Create Practice Flow

Use a short wizard because teachers need guidance, but keep editing flexible after creation.

Step 1: Basics

- Title
- Skill: Reading or Listening
- Academic or General Training, optional for now
- Difficulty: easy, medium, hard
- Free or paid
- Description
- Estimated duration
- Practice mode settings
- Exam mode settings

Step 2: Content

- Reading: add three passages by default, but allow fewer for short practice.
- Listening: add four parts by default, each with audio upload and transcript textarea.

Step 3: Questions

- Add question groups inside each section/part.
- Group-level instruction, for example `Questions 1-5: Choose ONE WORD ONLY`.
- Add questions from templates.

Step 4: Answers And Review

- Correct answer(s)
- Accepted alternatives
- Answer location
- Evidence quote
- Explanation
- Common mistake
- Teacher tip

Step 5: Preview And Publish

- Preview as student in Practice mode.
- Preview result review.
- Validation checklist before publish.
- Publish button disabled until required fields are complete.

### Reading Create Flow: PDF-First AI Import

Reading practices should not require teachers to manually type passages. The
primary creation path should be **upload PDF -> AI detects structure -> teacher
adds answers and answer locations -> publish**.

Why PDF-first:

- IELTS Reading papers often depend on original layout, page breaks, grouped
  question instructions, tables, images, watermarks, and section flow.
- Text extraction can be useful but imperfect. AI/OCR may misread headings,
  lose formatting, merge lines incorrectly, or misunderstand question grouping.
- Keeping the original PDF as the source of truth gives students the most
  realistic reading experience and avoids forcing teachers to repair a full
  recreated document.

Recommended teacher workflow:

```text
Create Reading Practice

Step 1: Upload PDF
[Drop PDF here] [Choose file]
Show upload progress, page count, and first-page preview.

Step 2: AI Import
System extracts page images, raw text per page, section candidates, question
groups, question numbers, task types, and instructions.

Step 3: Teacher Review
Left: PDF viewer
Right: detected question groups
Teacher confirms or edits question numbers/types.

Step 4: Answers And Locations
Teacher clicks a question, enters the correct answer, then highlights the
answer location directly on the PDF or chooses page + quote.

Step 5: Preview And Publish
Student preview opens the original PDF beside the answer sheet.
Publishing is blocked until required answers are complete.
```

Teacher UX requirements:

- Do not ask teachers to retype passages by default.
- Show the original PDF immediately after upload, even while AI extraction is
  still pending.
- Make AI output clearly editable and confidence-aware. Low-confidence detected
  question groups should be visually marked for review.
- Let teachers add missing question groups manually, but from templates, not
  blank forms.
- Let teachers mark answer locations using page number, selected text quote,
  and later bounding box coordinates.
- Save import progress as a draft so teachers can leave and continue later.
- Keep the teacher's core job small: verify question grouping, add answer keys,
  and mark where the answer is found.

Student UX requirements:

- Reading attempt view should use the original PDF viewer plus a structured
  answer sheet.
- Desktop layout: PDF on the left, sticky answer sheet on the right, question
  navigator for `1-40`.
- Mobile layout: tabs for `PDF` and `Answers`, with a sticky question navigator.
- Review mode should jump from a question to the PDF page and show the teacher's
  highlighted/quoted answer location.
- If AI extraction fails, students can still use the PDF, but scoring requires
  teacher-entered answer keys.

Backend/import pipeline:

1. Store the original PDF via UploadThing.
2. Render page previews/images for fast PDF viewing and location annotation.
3. Extract raw text per page.
4. Ask AI to propose:
   - sections
   - question groups
   - question numbers
   - question type
   - instructions
   - likely passage/page references
5. Store AI output as a draft import result with confidence metadata.
6. Require teacher approval before publishing.

Suggested data additions:

- `practice_pdf_asset`: `practiceId`, UploadThing key, file URL, file name,
  page count, processing status.
- `practice_pdf_page`: `assetId`, page number, preview image URL, extracted
  text, dimensions.
- `practice_ai_import`: `practiceId`, raw model output, status, confidence,
  error message, created/updated timestamps.
- `practice_answer_location`: `questionId`, page number, selected quote,
  bounding boxes, note.

MVP scope:

- Upload one PDF per Reading practice.
- Render PDF/page preview.
- AI detects question groups and types.
- Teacher enters answers and selects page + evidence quote.
- Student reads original PDF and answers in the app.
- Review shows correct answer, teacher explanation, page number, and evidence
  quote.

Phase 2:

- Bounding-box highlight annotation on PDF pages.
- Better OCR fallback for scanned PDFs.
- AI-suggested answer locations.
- Automatic question group confidence scoring.
- Duplicate/import from existing PDF practice.

## Editor UX

Use a persistent editor shell:

```text
Top bar:
Back | Practice title | Draft status | Last saved | Preview | Publish

Left rail:
Basics
Reading Passage 1 / Listening Part 1
Question groups
Answers & review
Settings

Main canvas:
Selected editor panel

Right inspector:
Validation, question count, publish readiness, quick tips
```

Teacher-friendly behaviors:

- Auto-save drafts after changes with a visible `Saved` / `Saving` state.
- Allow manual `Save draft`.
- Show inline field validation only after attempted publish or after a teacher leaves a required field.
- Use templates for question groups so teachers do not start from a blank page.
- Allow duplicate question group and duplicate question.
- Allow drag/reorder sections and questions later; MVP can use move up/down buttons.
- Show question numbering automatically so teachers do not manually maintain `Question 17`.
- Keep answer metadata close to each question, but collapsed by default under `Answer & review`.

## Question Templates

Official IELTS Reading task types include multiple choice, identifying information, identifying writer views/claims, matching information, matching headings, matching features, matching sentence endings, sentence completion, summary completion, note completion, table completion, flow-chart completion, diagram label completion, and short-answer questions. Official IELTS Listening task types include multiple choice, matching, plan/map/diagram labelling, form/note/table/flow-chart/summary completion, and sentence completion.

The database stores two related concepts:

- `questionType`: the IELTS task type.
- `interactionType`: how the student answers in the UI, such as radio, checkbox, text input, select, drag-and-drop, or image labelling.

Each template should define:

- Answer input type
- Required teacher fields
- Student answer UI
- Scoring strategy
- Review display

### Reading Question Types

| Question type                    | DB value                    | Teacher UI / UX                                                                                                                                                   | Student UI / UX                                                                                                         |
| -------------------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Multiple choice, one answer      | `multiple_choice_single`    | Teacher enters a stem, 2+ options, marks one correct option, and can add answer location/evidence.                                                                | Radio choice list. Keep choices vertical and easy to scan.                                                              |
| Multiple choice, multiple answer | `multiple_choice_multiple`  | Teacher enters a stem, options, required number of answers, and marks all correct answers. Validation blocks publish if the required answer count does not match. | Checkbox list with instruction such as `Choose TWO letters`.                                                            |
| True / False / Not Given         | `true_false_not_given`      | Teacher creates a statement and selects TRUE, FALSE, or NOT GIVEN. Review fields should strongly prompt `why false` or `why not given`.                           | Three-option segmented/radio control. Show the exact statement beside the options.                                      |
| Yes / No / Not Given             | `yes_no_not_given`          | Same layout as TFNG, but copy says it checks the writer's view/claim. The explanation helper should remind teachers not to use factual wording.                   | Three-option segmented/radio control labelled YES, NO, NOT GIVEN.                                                       |
| Matching information             | `matching_information`      | Teacher enters prompts and paragraph/section targets. Provide a paragraph picker (`A`, `B`, `C`) and allow reused paragraphs when IELTS allows it.                | Dropdown or drag-to-paragraph interaction. Drag/drop is optional; dropdown is better fallback for mobile/accessibility. |
| Matching headings                | `matching_headings`         | Teacher enters heading options and maps each paragraph/section to a heading. UI should show headings on one side and passage paragraphs on the other.             | Drag heading to paragraph on desktop; select control per paragraph on mobile.                                           |
| Matching features                | `matching_features`         | Teacher enters features/people/items and statements to match. Allow one feature to be used more than once if enabled.                                             | Select or drag matching. Show feature key persistently.                                                                 |
| Matching sentence endings        | `matching_sentence_endings` | Teacher enters sentence starts and ending options. Validation checks each start has one correct ending.                                                           | Select ending per sentence start; drag/drop can be enabled later.                                                       |
| Sentence completion              | `sentence_completion`       | Teacher enters sentence text with blanks and answer keys. Include word-limit helper (`ONE WORD ONLY`, etc.).                                                      | Inline text inputs inside sentence blanks where possible; mobile can stack blank inputs below the sentence.             |
| Summary completion               | `summary_completion`        | Teacher enters a paragraph summary with blanks. Optionally add a word bank.                                                                                       | Fill blanks in a paragraph; if word bank exists, support drag/drop on desktop and tap-to-fill/select on mobile.         |
| Note completion                  | `note_completion`           | Teacher enters short notes/bullets with blanks.                                                                                                                   | Text inputs embedded in note rows.                                                                                      |
| Table completion                 | `table_completion`          | Teacher builds a small table with blank cells and answer keys. Use row/column controls, not free-form HTML.                                                       | Table with text inputs in blank cells; on mobile, convert to stacked labelled rows if needed.                           |
| Flow-chart completion            | `flow_chart_completion`     | Teacher creates ordered steps with blank labels.                                                                                                                  | Step list/flow layout with text inputs. Avoid horizontal-only flow on mobile.                                           |
| Diagram label completion         | `diagram_label_completion`  | Teacher uploads/chooses an image, places label targets, and sets correct answers. Phase 1 can support simple numbered labels without exact coordinate editing.    | Image plus numbered answer inputs. Later support click/drag labels if image annotation is available.                    |
| Short answer                     | `short_answer`              | Teacher enters prompt, answer key, accepted alternates, and word/number limits.                                                                                   | Short text input with answer format hint.                                                                               |

### Listening Question Types

| Question type                                 | DB value                                                                                                | Teacher UI / UX                                                                                                                          | Student UI / UX                                                                                   |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Multiple choice, one answer                   | `multiple_choice_single`                                                                                | Same as Reading, but answer location can reference part and approximate time/transcript paragraph.                                       | Radio list under audio player.                                                                    |
| Multiple choice, multiple answer              | `multiple_choice_multiple`                                                                              | Same as Reading, with required answer count.                                                                                             | Checkbox list with clear count instruction.                                                       |
| Matching                                      | `matching`                                                                                              | Teacher creates prompts and option set. Allow option reuse toggle.                                                                       | Select or drag/drop matching. Use select fallback on mobile.                                      |
| Plan/map/diagram labelling                    | `plan_map_diagram_labeling`                                                                             | Teacher uploads image/diagram via UploadThing, adds numbered labels and answer keys. Keep exact coordinate annotation phase 2 if needed. | Image/map with answer inputs by label number; future desktop drag/drop can place labels directly. |
| Form/note/table/flow-chart/summary completion | `form_completion`, `note_completion`, `table_completion`, `flow_chart_completion`, `summary_completion` | Teacher chooses the visual structure, enters blanks, answer keys, and transcript location.                                               | Text inputs inside the form/note/table/flow/summary.                                              |
| Sentence completion                           | `sentence_completion`                                                                                   | Teacher enters sentence blanks, word limits, answer keys, and transcript evidence.                                                       | Inline or stacked blank inputs.                                                                   |

Drag-and-drop guidance:

- Treat drag/drop as an `interactionType`, not as a separate IELTS question type.
- Every drag/drop task must have a keyboard/mobile fallback, usually `select`.
- Good first drag/drop candidates: matching headings, matching features, matching sentence endings, map/diagram labelling, and summary completion with a word bank.
- Store the same answer shape regardless of interaction, so scoring works the same for drag/drop and select fallback.

Example template contract:

```ts
type QuestionTemplate = {
  type: 'short_answer'
  label: 'Short answer'
  defaultInstruction: 'Write NO MORE THAN TWO WORDS AND/OR A NUMBER.'
  answerShape: 'text'
  supportsAlternates: true
  supportsMultipleCorrectAnswers: false
  reviewLocationHint: 'Paragraph B, sentence 3 or Listening Part 2 transcript line'
}
```

## Answer And Review Model

Per question, store:

- `answerKey`: canonical answer or answers.
- `acceptedAlternates`: accepted variants, case-insensitive and trimmed.
- `points`: default `1`.
- `answerLocation`: teacher-friendly location string.
- `evidenceQuote`: short supporting quote from passage or transcript.
- `explanation`: why the answer is correct.
- `commonMistake`: likely wrong reasoning.
- `teacherTip`: strategy or vocabulary note.
- `difficultyNote`: private or public depending on product choice; default public after submission.

For Listening, also store at section/part level:

- `audioAssetKey`
- `transcriptText`
- `speakerLabels` optional
- `audioDurationSeconds` optional

Do not require timestamped transcripts in V1.

## Student Review UX

### Reading Review

After submission:

```text
Score summary
Filters: All | Incorrect | Correct | Flagged

Question review row:
Question prompt
Your answer
Correct answer
Answer location
Evidence quote
Explanation
Common mistake
Teacher tip
```

For answer location, make it visually distinct but not loud. A compact callout works:

```text
Answer location
Paragraph C, sentence 2
```

### Listening Review

After submission:

```text
Sticky compact audio player
Part tabs: Part 1 | Part 2 | Part 3 | Part 4

Question review list
Transcript panel under the player
```

Behavior:

- Student can replay the audio freely in review.
- Full teacher-provided transcript appears under the player.
- No need to sync transcript lines with audio yet.
- If teacher added `answerLocation`, show it as text such as `Part 2, transcript paragraph 3` or `Part 2, around 01:13`.
- In Real exam mode, replay stays blocked during the attempt if strict mode is enabled, but review always allows replay after final submission.

## Data Model Plan

Recommended database additions:

```text
practice
  id, title, skill(reading|listening), testType(academic|general|null),
  difficulty, description, status(draft|published|archived),
  isFree, priceVnd, timerSeconds, createdBy, createdAt, updatedAt

practice_section
  id, practiceId, order, title, instructions,
  passageText, audioAssetKey, transcriptText, createdAt, updatedAt

practice_question_group
  id, sectionId, order, title, instructions, questionType

practice_question
  id, groupId, order, prompt, optionsJson, answerInputConfigJson,
  answerKeyJson, acceptedAlternatesJson, points,
  answerLocation, evidenceQuote, explanation, commonMistake,
  teacherTip, difficultyNote, createdAt, updatedAt

practice_attempt
  id, userId, practiceId, mode(practice|exam), status,
  startedAt, submittedAt, rawScore, bandScore, durationSeconds

practice_answer
  id, attemptId, questionId, responseJson, isCorrect, pointsAwarded
```

Naming can be `paper` instead of `practice` if you want to keep the PRD vocabulary. The UI can still say `Practice`; internally, choose one domain word and use it everywhere.

## API Plan

Teacher/manage APIs:

```text
GET    /api/manage/practices
POST   /api/manage/practices
GET    /api/manage/practices/:id
PATCH  /api/manage/practices/:id
POST   /api/manage/practices/:id/sections
PATCH  /api/manage/practices/:id/sections/:sectionId
POST   /api/manage/practices/:id/question-groups
POST   /api/manage/practices/:id/questions
PATCH  /api/manage/practices/:id/questions/:questionId
POST   /api/manage/practices/:id/duplicate
POST   /api/manage/practices/:id/publish
POST   /api/manage/practices/:id/archive
GET    /api/manage/practices/:id/preview
```

Student APIs:

```text
GET    /api/practices
GET    /api/practices/:id
POST   /api/practices/:id/start
POST   /api/attempts/:attemptId/answers
POST   /api/attempts/:attemptId/submit
GET    /api/attempts/:attemptId/review
```

Security:

- Use separate serializers for teacher edit, student attempt, and student review.
- Student attempt serializer excludes all correct-answer and explanation fields.
- Student review serializer includes correct answer and explanation only after submission.
- Server computes score; client never self-scores.

## UI Component Plan

Use existing shadcn-style components:

- `Table` for practice lists.
- `InputGroup` for search.
- `Select` for filters.
- `Tabs` or segmented controls for Reading/Listening editor panels.
- `Accordion` or collapsible sections for question groups.
- `Sheet` for quick edit on smaller screens.
- `AlertDialog` for archive/delete confirmation.
- `Badge` for status and skill.
- `Empty` for empty states.
- `Textarea` for passage, transcript, explanation, and tips.
- `Field` components for validation and helper text.

Avoid:

- One giant nested card around the whole page.
- Free-form JSON editing for teachers.
- Showing answer keys in student attempt payloads.
- Asking teachers to manually number questions.
- Requiring timestamps for Listening transcript in V1.

## Validation Rules

Publish validation:

- Basics: title, skill, difficulty, status.
- Reading: at least one section with passage text.
- Listening: each published listening section has either audio asset or a clear draft blocker; transcript recommended but can be required if review quality is a priority.
- Each section has at least one question group.
- Each question has prompt and answer key.
- Multiple choice questions have at least two options and at least one correct option.
- Gap-fill/short-answer questions have word-limit instruction.
- Every question should warn, not block, if explanation or answer location is empty.

Warnings:

- Missing explanation.
- Missing answer location.
- Missing evidence quote.
- No accepted alternates for a free-text answer.
- Listening transcript is empty.

## Suggested Phases

### Phase 1: Reading Authoring MVP

- Add `teacher` role migration and shared management auth helper.
- Add practice tables for Reading.
- Build `/dashboard/manage-practices` list page.
- Build create/edit basics and Reading section editor.
- Support question templates: multiple choice, short answer, sentence completion, True/False/Not Given.
- Add publish validation.
- Add preview as student.

### Phase 2: Student Attempt And Review For Reading

- Build student practice list.
- Build Reading test player.
- Implement server-side scoring.
- Build result/review page with explanation, answer location, evidence, common mistake, and teacher tip.

### Phase 3: Listening Authoring

- Add Listening section editor with four default parts.
- Add audio upload/storage.
- Add transcript textarea per part.
- Add listening question templates.
- Add review preview with replay player and transcript panel.

### Phase 4: Listening Student Attempt And Review

- Build Listening attempt player.
- Practice mode can allow replay depending on paper settings.
- Real exam mode should follow strict playback settings.
- Review mode always allows replay and shows full transcript.

### Phase 5: Teacher Analytics

- Add per-practice stats: attempts, avg score, completion rate, hardest questions.
- Add question-level insights: wrong-answer frequency and common wrong choices.
- Add duplicate practice and import/export later.

## Open Decisions

- Use internal name `practice` or `paper`. Recommendation: keep `paper` if continuing the PRD model, but use `Practice` in UI.
- Whether transcript is required before publishing a Listening practice. Recommendation: require transcript for published Listening because it is essential to review UX.
- Whether teachers can publish paid practices in MVP. Recommendation: allow `free` first, keep price fields disabled until payment flow is stable.
- Whether Practice mode can reveal tips immediately after an answer. Recommendation: keep hidden until submission for V1 to reduce state complexity.
- Whether image-based diagram/map labelling is in Listening MVP. Recommendation: phase 2 for Listening authoring unless upload/annotation support is ready.

## Acceptance Criteria

- Teacher can create a draft Reading practice with sections, question groups, questions, correct answers, and explanations.
- Teacher can preview the practice and the post-submit review before publishing.
- Teacher cannot publish a practice with missing required basics, missing questions, or missing answer keys.
- Student attempt APIs do not expose answer keys or review notes before submission.
- Student review displays correct answer, answer location, evidence, explanation, common mistake, and teacher tip after submission.
- Listening review allows audio replay and shows the full teacher-provided transcript below the player.
- Manage Practices list supports search, filters, pagination, status badges, and teacher-scoped access.
