# Product Requirements Document — IeltsPracticeOnline

**Version:** 1.1
**Status:** Draft
**Last updated:** 2026-07-07
**Document language:** English (product UI and content are English-only)

---

## 1. Overview

IeltsPracticeOnline is a web platform where learners take IELTS practice tests and receive instant, automated scoring. Students sign in with Google, choose either **Practice mode** or **Real exam mode** for each paper, work through published test papers, and get a band-score estimate the moment they submit. Some papers are free; others are unlocked per-paper via a VietQR bank transfer. Admins upload and manage the test papers and oversee users.

The product is intentionally scoped around two verbs the user cares about most: **take a test** and **get it scored**. The test-taking experience should feel close to the real computer-delivered IELTS exam on desktop, while remaining fully usable on mobile.

### 1.1 Problem statement

IELTS candidates need cheap, on-demand, realistic practice with immediate feedback. Most free resources have no scoring; most scored platforms require an upfront subscription. This product lets a student pay only for the specific papers they want, while still offering a free tier to build trust.

### 1.2 Goals

- Let a student go from "landing page" to "scored result" in as few steps as possible.
- Provide accurate, automatic band scoring for objectively-gradable sections.
- Give admins a simple pipeline to publish new papers without engineering help.
- Monetize per-paper through VietQR with automatic payment confirmation.
- Deliver a fully responsive, mobile-first experience so a student can take and complete a test on a phone as comfortably as on a desktop.
- Let students choose between a guided **Practice mode** and a strict **Real exam mode** before starting each attempt.
- Provide a realistic IELTS-style test player: visible timer, section/question navigation, no answer-key exposure before submission, and a serious exam-focused interface.

### 1.3 Non-goals (V1)

- No mobile native app — the web app is fully responsive and covers all devices (see §6.1).
- No live tutoring, forums, or social features.
- No automated Speaking scoring (audio evaluation) — see §5.4 for phasing.
- No subscription/recurring billing — payment is strictly per-paper.
- No gamified test experience in the exam player; the practice dashboard can be friendly, but the test-taking UI should stay focused and exam-like.

### 1.4 MVP scope recommendation

The client MVP should prove the core value before adding all operational polish. Recommended first release:

- Reading-only practice papers first; Listening is added after the Reading test player, scoring, and payment flow are stable.
- Student Google sign-in, paper catalog, test player, scoring, result review, and attempt history.
- Practice mode and Real exam mode for each paper.
- Basic admin paper publishing, either through a simple editor or structured JSON/CSV import.
- VietQR payment details and manual admin confirmation first; automatic bank webhook confirmation can follow once the provider is confirmed.
- Fully responsive student experience, with desktop split-screen and mobile passage/question tabs.

---

## 2. Target users & roles

The platform has exactly **two roles**. Role is stored in the Better Auth user/session model and mirrored in the app database.

| Role        | Who they are                     | Core capability                                                                                                               |
| ----------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Student** | A learner practising for IELTS   | Browse papers, purchase paid papers, take tests, view scored results and history                                              |
| **Admin**   | Platform operator / content team | Create & publish papers, set price/free flag, manage users, view payments, and view usage/submissions for papers they created |

### 2.1 Personas

- **Mai, 21, student.** Wants to practise Reading before her exam next month. Signs in with Google, does two free papers, buys one paid paper for a specific topic.
- **Hùng, admin.** Publishes a new Reading paper with its answer key, prices it, and confirms paid unlocks. Later, when Listening is added, he uploads audio with Listening papers.

---

## 3. Success metrics

| Metric                                    | Target (first 90 days)                                                                                                             |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Sign-up → first completed test conversion | ≥ 40%                                                                                                                              |
| Free → paid conversion                    | ≥ 8%                                                                                                                               |
| Median time from submit to scored result  | ≤ 3 seconds                                                                                                                        |
| Payment confirmation success rate         | ≥ 95%; manual confirmation is acceptable for MVP, automated confirmation target is ≤ 2 minutes once webhook integration is enabled |
| Scoring correctness vs. answer key        | 100% (deterministic)                                                                                                               |

---

## 4. Tech stack & architecture

### 4.1 Stack summary

| Layer          | Choice                         | Notes                                                     |
| -------------- | ------------------------------ | --------------------------------------------------------- |
| Monorepo       | **Turborepo** + Bun workspaces | Shared caching, task pipelines                            |
| Frontend       | **Vite** + React + TypeScript  | SPA; TanStack Router/Query                                |
| Backend        | **Hono** (TypeScript)          | Lightweight API; runs on Node or edge runtime             |
| Auth           | **Better Auth**                | Google OAuth sign-in, sessions, role metadata             |
| Database       | **Neon Postgres**              | Via Drizzle ORM (type-safe, serverless-friendly)          |
| Payments       | **VietQR**                     | QR generation + bank webhook for confirmation             |
| Object storage | **UploadThing**                | Audio files, images, upload validation                    |
| Styling        | Tailwind CSS                   | Utility-first; mobile-first responsive; shared UI package |

### 4.2 Monorepo layout (Turborepo)

```
ielts-practice-online/
├─ apps/
│  ├─ web/                # Vite + React SPA (student & admin UI)
│  └─ api/                # Hono backend
├─ packages/
│  ├─ db/                 # Drizzle schema, migrations, client
│  ├─ shared/             # Shared types, Zod schemas, band-score tables
│  ├─ ui/                 # Reusable React components (Tailwind)
│  └─ config/             # ESLint, tsconfig, tailwind presets
├─ turbo.json            # Task pipeline (build, dev, lint, test)
├─ bun.lock
└─ package.json
```

### 4.3 `turbo.json` (illustrative)

```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "build": { "dependsOn": ["^build"], "outputs": ["dist/**"] },
    "dev": { "cache": false, "persistent": true },
    "lint": {},
    "test": { "dependsOn": ["^build"] }
  }
}
```

### 4.4 High-level architecture

```
                 ┌────────────────────────┐
                 │   Browser (Vite SPA)    │
                 │  student + admin UI     │
                 └───────────┬────────────┘
                             │ Better Auth session
                             ▼
                 ┌────────────────────────┐
                 │     Hono API           │
                 │  auth middleware       │
                 │  tests / scoring / pay │
                 └───┬───────────┬────────┘
                     │           │
          ┌──────────▼──┐   ┌────▼─────────┐
          │ Neon        │   │ UploadThing  │
          │ (Drizzle)   │   │ audio/images │
          └─────────────┘   └──────────────┘
                     ▲
                     │ webhook (payment confirmed)
          ┌──────────┴───────────┐
          │ VietQR + bank recon  │
          │ service (Sepay/Casso)│
          └──────────────────────┘
```

### 4.5 Auth flow (Better Auth)

1. Student clicks **Sign in with Google**; Better Auth handles OAuth.
2. Better Auth creates a session; the SPA sends the session cookie with API requests.
3. Hono middleware validates the session and reads the app role from the auth/database user record.
4. On first sign-in, the API ensures a user profile exists in Neon with default role `student`.
5. Admin role is granted manually through a protected admin endpoint or direct ops workflow, then reflected on next session read.

---

## 5. Functional requirements

### 5.1 Authentication & accounts

- **FR-A1** Users sign in exclusively via Google through Better Auth (no email/password in V1).
- **FR-A2** On first login, a user record is created with role `student`.
- **FR-A3** Every API request is authenticated; role checks gate admin routes.
- **FR-A4** Sign-out clears the Better Auth session.

### 5.2 Test papers (content model)

A **Paper** is one practice test. The recommended MVP starts with **Reading** paper types because they are auto-gradable and do not require audio playback/storage. V1 may support **Listening** after the Reading flow is stable. Writing/Speaking are phased (§5.4).

- **FR-P1** A paper has: title, skill (Reading/Listening), difficulty, description, `isFree` flag, `price` (VND, if paid), status (draft/published/archived), and audio asset (Listening only).
- **FR-P2** A paper contains ordered **Sections**, each with ordered **Questions**.
- **FR-P3** Supported question types in V1: multiple choice (single answer), multiple choice (multi answer), gap-fill / short answer, true-false-not-given, matching.
- **FR-P4** Each question stores the correct answer(s) and points. Answer keys are never sent to the client until after submission.
- **FR-P5** A paper can be started in either `practice` mode or `exam` mode. The selected mode is stored on the attempt.
- **FR-P6** A paper can define its own raw-score-to-band conversion table. If omitted, the system uses the default table for that skill.
- **FR-P7** Each question can include teacher-authored review content: explanation, answer location, related passage/audio reference, common mistakes, and practice tips.
- **FR-P8** Teacher-authored review content is hidden during the attempt and shown only after submission, or in Practice mode after the student has answered if that behavior is explicitly enabled for the paper.

### 5.2.2 Teacher explanations, answer locations, and tips

Teachers/admins need to help students understand why an answer is correct, not only whether it is correct. Each question can have optional review metadata:

- **Explanation:** Plain-English reason why the correct answer is correct.
- **Answer location:** Where the answer appears, such as `Paragraph B`, `Line 14`, `Sentence 2`, or `Listening Part 2, 01:13-01:26`.
- **Evidence quote:** Short excerpt from the passage or transcript that supports the answer.
- **Common mistake:** Why students may choose a wrong answer.
- **Tip:** A learning note, strategy, vocabulary hint, grammar note, or IELTS technique.
- **Difficulty note:** Optional teacher note explaining why the question is easy, medium, or hard.

Example:

```text
Question 7
Correct answer: FALSE
Answer location: Paragraph C, lines 3-5
Evidence quote: "The program was delayed until 2018, despite being announced in 2015."
Explanation: The statement says the program started in 2015, but the passage says it was only announced in 2015 and delayed until 2018.
Common mistake: Students may match the year 2015 without checking the verb "started".
Tip: For TRUE/FALSE/NOT GIVEN, compare the full meaning of the statement, not only matching keywords.
```

### 5.2.1 Practice mode vs. Real exam mode

Before starting a paper, the student chooses one of two modes:

| Mode               | Purpose             | Expected behavior                                                      |
| ------------------ | ------------------- | ---------------------------------------------------------------------- |
| **Practice mode**  | Learning and review | More forgiving; can be used for studying, reviewing, and retrying.     |
| **Real exam mode** | IELTS simulation    | Strict, timed, focused, and close to the real computer-delivered exam. |

Practice mode requirements:

- **FR-MODE-P1** Student can start without pressure; timer can be optional if the paper allows it.
- **FR-MODE-P2** Student can navigate freely between all sections and questions.
- **FR-MODE-P3** Student can flag questions for review.
- **FR-MODE-P4** Student can submit manually when ready.
- **FR-MODE-P5** Result page shows band estimate, raw score, correct answers, explanations if available, and question-by-question review.
- **FR-MODE-P6** Retakes are allowed and saved as separate attempts.
- **FR-MODE-P7** If enabled by the paper creator, Practice mode can reveal teacher tips after the student answers a question, but never before the student enters an answer.

Real exam mode requirements:

- **FR-MODE-E1** Timer is mandatory and starts when the attempt begins.
- **FR-MODE-E2** The UI should remove distractions and look like a serious IELTS computer-delivered exam environment.
- **FR-MODE-E3** Student can navigate between questions and sections as IELTS allows, but cannot see answers or explanations before submission.
- **FR-MODE-E4** Attempt auto-submits when the timer reaches zero.
- **FR-MODE-E5** Student must confirm before manual submission.
- **FR-MODE-E6** Warning states appear at 10 minutes and 5 minutes remaining.
- **FR-MODE-E7** Result page clearly labels the score as an estimated practice score, not an official IELTS score.
- **FR-MODE-E8** For Listening exam mode, audio behavior should be strict when implemented: limited replay/seeking according to the configured paper rules.
- **FR-MODE-E9** Real exam mode never reveals tips, explanations, answer locations, or evidence until after final submission.

### 5.3 Taking a test & scoring

- **FR-T1** A student can start a paper only if it is free, or already unlocked via payment.
- **FR-T2** Before the attempt starts, the student selects **Practice mode** or **Real exam mode** and sees a short explanation of the mode rules.
- **FR-T3** During an attempt, answers are auto-saved so a refresh does not lose progress. For MVP, this can be simplified to save on answer change and submit, then expanded to timed auto-save.
- **FR-T4** A configurable timer (per paper) counts down. In Real exam mode, the timer is required and the attempt auto-submits on expiry. In Practice mode, the timer can be optional based on paper settings.
- **FR-T5** The test player includes a visible timer, section tabs, question navigator, answer status indicators, and flag-for-review controls.
- **FR-T6** On submit, the **scoring engine** compares answers to the key server-side and computes:
  - raw score (correct answers),
  - IELTS band score via the raw→band conversion table for that skill/paper,
  - per-question correctness for review.
- **FR-T7** The student sees an immediate result page: band score, raw score, mode used, time used, and a question-by-question review with correct answers and their own answers.
- **FR-T8** Every attempt is saved to attempt history, viewable later. Attempt history shows the selected mode.
- **FR-T9** The student can retry a paper. Each retry creates a new attempt so progress over time can be compared.
- **FR-T10** In result review, each question can show the correct answer, student's answer, correctness, answer location, evidence quote, explanation, common mistake, and teacher tip when available.

> **Scoring rules:** Gap-fill answers are matched case-insensitively, trimmed, with a configurable set of accepted alternates per question (e.g. "colour"/"color"). Default band conversion tables (raw score → band) are stored in `packages/shared` and versioned; individual papers can override the default with their own conversion table.

### 5.4 Writing & Speaking (phased)

- **Phase 2:** Writing tasks accept a typed response and are scored by an AI grader (LLM-based rubric scoring for Task Achievement, Coherence, Lexical Resource, Grammar). Flagged as "estimated" and optionally reviewable by an admin.
- **Phase 3:** Speaking — audio upload + AI evaluation. Out of scope for V1.

### 5.5 Free vs. paid papers & payment (VietQR)

- **FR-M1** Each paper is either free (`isFree = true`) or paid with a VND price.
- **FR-M2** For a paid paper, a student initiates a **purchase**, which creates a `Payment` record (status `pending`) with a unique reference code.
- **FR-M3** The system generates a **VietQR** code encoding the receiving bank account, amount, and the reference code as the transfer memo.
- **FR-M4** The student scans the QR in their banking app and transfers the exact amount with the memo.
- **FR-M5** A bank-reconciliation webhook (e.g. Sepay/Casso, or a bank API) notifies the backend of incoming transactions. The backend matches by amount + reference code and marks the payment `confirmed`.
- **FR-M6** On confirmation, the paper is unlocked for that user (an `Entitlement` record is created) and the student is notified in-app.
- **FR-M7** If no matching transfer arrives within a timeout (e.g. 15 min), the payment expires; the student can retry.
- **FR-M8** All state transitions are idempotent; a duplicate webhook must not double-unlock or double-charge.
- **FR-M9** **Same-device (mobile) case:** when the student is paying from the same phone that displays the QR, scanning is not possible. The payment screen must also show the raw transfer details (bank, account number, exact amount, reference memo) with one-tap copy, and where supported a deep link that opens the banking app pre-filled. The QR remains for the cross-device (desktop) case.

> **Note on VietQR:** VietQR only standardizes the QR/transfer. Automatic confirmation requires a service that reads incoming bank transactions and calls our webhook. Manual admin confirmation is available as a fallback.

### 5.6 User management (admin)

- **FR-U1** Admin can list users with search and pagination (name, email, role, join date, # attempts).
- **FR-U2** Admin can change a user's role (student ↔ admin).
- **FR-U3** Admin can view a user's attempts and payments.
- **FR-U4** Admin can deactivate a user (blocks sign-in access).

### 5.7 Paper management (admin)

- **FR-C1** Admin can create a paper: metadata, sections, questions, answer keys, and (for Listening) upload audio.
- **FR-C2** Admin can set `isFree` or a price.
- **FR-C3** Admin can save as draft, publish, or archive.
- **FR-C4** Admin can preview a paper as a student would see it.
- **FR-C5** Admin can view aggregate stats per paper (attempts, avg band, revenue).
- **FR-C6** The admin who created a paper can view which students started, submitted, or purchased that paper.
- **FR-C7** For each paper they created, the admin can view attempt details: student name/email, selected mode, start time, submit time, duration, raw score, band score, answer correctness, and flagged questions.
- **FR-C8** For each paid paper they created, the admin can view payment/unlock details: payment status, amount, reference code, confirmed time, and entitlement status.
- **FR-C9** Creator visibility is scoped to papers created by that admin unless the admin has a platform-owner permission. Platform owners can view all papers and all submissions.
- **FR-C10** Student answer review shown to admins must follow privacy rules: only test-related data is shown; sensitive account/session data is never exposed.
- **FR-C11** Admin can add optional teacher review content per question: explanation, answer location, evidence quote, common mistake, tip, and difficulty note.
- **FR-C12** Admin can preview the post-submit review page to verify that explanations, locations, and tips appear correctly.
- **FR-C13** Admin can configure whether Practice mode shows tips only after final submission or after each answered question. Real exam mode always shows them only after final submission.

---

## 6. Non-functional requirements

- **Performance:** Scoring computed server-side in < 500 ms; result page render < 3 s end-to-end.
- **Responsiveness:** Fully responsive, mobile-first — see §6.1.
- **Security:** Answer keys never exposed pre-submission; all admin routes role-gated; creator-scoped admin views only expose papers/submissions the admin is allowed to see; payment webhook signature-verified.
- **Reliability:** Payment confirmation idempotent and auditable; answers are saved reliably during the attempt. MVP may save on answer change, then expand to timed auto-save every ~10 s.
- **Scalability:** Stateless Hono API; horizontal scaling; audio served from object storage/CDN.
- **Accessibility:** Keyboard-navigable test player; captions/transcript available for Listening after submission.
- **Observability:** Structured logs for scoring and payment events; alert on webhook failures.

### 6.1 Responsive design requirements

The entire product is **fully responsive and mobile-first**. Every student-facing screen must be fully usable on a phone; admin authoring screens are responsive but optimized for larger viewports where fine-grained editing happens.

- **NFR-R1** Layouts adapt fluidly across breakpoints — no horizontal scrolling, no clipped content, no fixed-width pages. Target breakpoints (Tailwind defaults): mobile `< 640px`, tablet `640–1024px`, desktop `> 1024px`.
- **NFR-R2** **Test player** works on mobile: reading passage and questions use a split/stacked or tabbed layout on small screens; the timer stays visible (sticky); navigation between questions is thumb-reachable.
- **NFR-R3** **Listening player** exposes accessible audio controls sized for touch, with a persistent play/pause and progress that doesn't obscure questions.
- **NFR-R4** Interactive targets meet a minimum touch size (~44×44px); inputs use appropriate mobile keyboards (e.g. numeric where relevant).
- **NFR-R5** **Result & review** pages reflow to single-column on mobile; the question-by-question review remains readable without pinch-zoom.
- **NFR-R6** **Payment screen** handles the same-device case (see FR-M9): when the student is on the phone they're paying from, QR scanning is impossible, so the UI offers copy-able bank details and/or a banking-app deep link.
- **NFR-R7** **Admin paper editor** is responsive down to tablet; on phones it remains functional (view, publish, quick edits) with a clear notice that full authoring is best on a larger screen.
- **NFR-R8** No feature is desktop-only for students. Verified on latest iOS Safari and Android Chrome plus desktop Chrome/Safari/Firefox/Edge.

### 6.2 Realistic IELTS test-player UX

The test player is the most important student experience. It should feel like a realistic computer-delivered IELTS environment while adapting cleanly to mobile.

Desktop Reading layout:

```text
--------------------------------------------------
| Paper title | Mode | Timer | Submit            |
--------------------------------------------------
| Section tabs: Passage 1 | Passage 2 | Passage 3 |
--------------------------------------------------
| Question navigator: 1 2 3 4 5 ... 40           |
--------------------------------------------------
| Left: Reading passage       | Right: Questions  |
| Independent scroll          | Independent scroll|
--------------------------------------------------
```

Mobile Reading layout:

```text
--------------------------------
| Timer | Mode | Submit         |
--------------------------------
| Section tabs                  |
--------------------------------
| Passage | Questions           |
--------------------------------
| Current content               |
--------------------------------
| Prev | Question 12/40 | Next  |
--------------------------------
```

Student test-player requirements:

- **NFR-UX1** Desktop Reading uses a split-screen layout: passage on the left, questions on the right, with independent scrolling.
- **NFR-UX2** Mobile Reading uses tabs or segmented controls for `Passage` and `Questions`; do not squeeze the desktop split-screen into a phone viewport.
- **NFR-UX3** Timer is sticky and visible throughout the attempt.
- **NFR-UX4** Question navigator shows answered, unanswered, current, and flagged states.
- **NFR-UX5** Bottom navigation on mobile provides thumb-friendly `Previous`, current question count, and `Next` controls.
- **NFR-UX6** Question instructions use IELTS-style wording such as `Choose ONE WORD ONLY`, `NO MORE THAN TWO WORDS`, and `TRUE / FALSE / NOT GIVEN` where applicable.
- **NFR-UX7** The test player uses a calm exam style: white/off-white background, high-contrast text, minimal animation, and no gamified visual treatment.
- **NFR-UX8** Submit always requires confirmation unless the timer expires.
- **NFR-UX9** Answer keys are never available before submission. Explanations, answer locations, and tips are normally shown after submission; Practice mode may reveal tips after a student answers only if enabled by the paper creator.
- **NFR-UX10** Result review is optimized for learning: summary first, then filters for `All`, `Incorrect`, `Correct`, and `Flagged` questions.
- **NFR-UX11** Question review should clearly separate `Your answer`, `Correct answer`, `Answer location`, `Evidence`, `Explanation`, `Common mistake`, and `Teacher tip`.
- **NFR-UX12** On mobile, explanation blocks stack vertically and remain readable without pinch-zoom.

Listening layout when implemented:

- **NFR-UX13** Audio controls remain visible and touch-friendly without covering questions.
- **NFR-UX14** Desktop Listening can use a full-width question area with sticky audio/timer controls.
- **NFR-UX15** Mobile Listening uses a sticky compact audio player above the questions.
- **NFR-UX16** Listening supports separate playback rules for Practice mode and Real exam mode.

---

## 7. Data model (core entities)

```
User            id, clerkId, email, name, role(student|admin), permission(platformOwner|null), status, createdAt
Paper           id, title, skill, difficulty, description, isFree, priceVnd,
                status(draft|published|archived), audioKey, timerSeconds,
                defaultBandTable(json), createdBy, createdAt
Section         id, paperId, order, title, instructions
Question        id, sectionId, order, type, prompt, options(json),
                answerKey(json), acceptedAlternates(json), points,
                explanation, answerLocation, evidenceQuote, commonMistake,
                teacherTip, difficultyNote
Attempt         id, userId, paperId, startedAt, submittedAt, status,
                mode(practice|exam), rawScore, bandScore, durationSeconds
Answer          id, attemptId, questionId, response(json), isCorrect, pointsAwarded
Entitlement     id, userId, paperId, source(purchase|free), createdAt
Payment         id, userId, paperId, amountVnd, referenceCode, status(pending|confirmed|expired|failed),
                qrPayload, bankTxnId, createdAt, confirmedAt
```

Relationships: a `User` has many `Attempts`, `Entitlements`, `Payments`. A `Paper` has many `Sections` → `Questions`. An `Attempt` has many `Answers`.

---

## 8. API surface (Hono, illustrative)

All routes require a valid Better Auth session unless noted. Admin routes require `role = admin`.

**Public / student**

```
GET    /api/papers                 # list published papers (+ locked/unlocked flag)
GET    /api/papers/:id             # paper metadata (no answer keys)
POST   /api/papers/:id/start       # begin attempt with mode=practice|exam (must be free or entitled)
POST   /api/attempts/:id/answer    # auto-save an answer
POST   /api/attempts/:id/submit    # score & return result
GET    /api/attempts               # my attempt history
GET    /api/attempts/:id           # my attempt result + review
POST   /api/payments               # create payment for a paper -> returns VietQR payload
GET    /api/payments/:id           # poll payment status
```

**Webhook**

```
POST   /api/webhooks/bank          # bank/recon service -> confirm payment (signature-verified)
POST   /api/uploadthing            # UploadThing callbacks for completed uploads
```

**Admin**

```
GET    /api/admin/users            # list/search users
PATCH  /api/admin/users/:id        # change role / status
POST   /api/admin/papers           # create paper
PATCH  /api/admin/papers/:id       # update / publish / archive / set price
POST   /api/admin/papers/:id/audio # create UploadThing upload for Listening audio
GET    /api/admin/papers/:id/stats # attempts, avg band, revenue
GET    /api/admin/papers/:id/attempts # students who started/submitted this paper, scoped by creator/platform owner
GET    /api/admin/attempts/:id     # attempt detail, answers, correctness, mode, timing, and score
GET    /api/admin/papers/:id/payments # payment/unlock records for this paper, scoped by creator/platform owner
GET    /api/admin/payments         # list payments
POST   /api/admin/payments/:id/confirm  # manual confirm fallback
```

---

## 9. Key user flows

### 9.1 Student takes a free paper

1. Sign in with Google (Better Auth).
2. Browse papers → open a free Reading paper.
3. Select **Practice mode** or **Real exam mode**.
4. Start attempt → answer questions → flag/review questions → submit.
5. See band score, raw score, mode used, time used, and question-by-question review.
6. Result saved to history.

### 9.2 Student buys a paid paper (VietQR)

1. Open a paid paper → click **Unlock**.
2. Backend creates a pending `Payment` with a reference code and returns a **VietQR** code.
3. Student scans QR in banking app (or, on the same phone, taps to copy bank details / open the banking app), and transfers the exact amount with the memo.
4. Bank recon service → webhook → backend matches amount + reference → marks `confirmed`.
5. Entitlement created; UI updates to **Unlocked**; student starts the paper.

### 9.3 Admin publishes a paper

1. Admin opens the paper editor → fills metadata, sections, questions, answer keys.
2. (Listening) uploads audio through UploadThing.
3. Sets free or price → **Publish**.
4. Paper appears in the student catalog.

### 9.4 Admin reviews usage for their paper

1. Admin opens **My papers**.
2. Selects a paper they created.
3. Views summary metrics: starts, submissions, completion rate, average raw score, average band score, revenue, and unlock count.
4. Opens the attempts table to see students who started/submitted the paper.
5. Opens an attempt detail page to review mode, timing, score, answers, correctness, and flagged questions.
6. For paid papers, opens payment records to verify pending, confirmed, expired, or failed unlocks.

---

## 10. Roadmap / milestones

| Phase                           | Scope                                                                                                                                                                    |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **M0 — Foundation**             | Turborepo + Vite + Hono + Better Auth + Neon wired; Google sign-in; user upsert; role gating                                                                             |
| **M1 — Reading MVP**            | Reading papers, Practice/Real exam mode selection, desktop split-screen test player, mobile passage/question tabs, server-side scoring, band conversion, attempt history |
| **M2 — Admin & content MVP**    | Basic paper creation/import, answer keys, publish/archive, preview as student                                                                                            |
| **M3 — Monetization MVP**       | Free/paid flag, VietQR payment details, entitlements, manual admin confirmation fallback                                                                                 |
| **M4 — Listening & automation** | Listening papers, UploadThing audio upload/player, mode-specific playback rules, bank webhook confirmation                                                               |
| **M5 — Polish**                 | Analytics per paper, accessibility, responsive QA across phone/tablet/desktop, error/observability, performance hardening                                                |
| **Phase 2+**                    | AI-graded Writing, then Speaking                                                                                                                                         |

---

## 11. Risks & open questions

- **Payment confirmation dependency:** VietQR alone can't auto-confirm; we depend on a bank reconciliation service. Which provider (Sepay, Casso, direct bank API)? Fallback = manual admin confirm.
- **Refunds:** Per-paper refunds policy is undefined for V1 — assume no refunds; needs confirmation.
- **Content sourcing:** Who authors papers, and are they original/licensed to avoid IP issues?
- **Listening audio hosting/bandwidth costs** at scale.
- **Band-score tables** vary by paper; confirm the conversion source used.
- **Realistic mobile IELTS UX:** real IELTS is desktop-first; mobile must be adapted with passage/question tabs rather than a compressed split-screen.
- **Practice vs. exam expectations:** confirm exactly how strict Real exam mode should be for Listening playback, pause behavior, and retakes.
- **Creator data access:** confirm whether every admin can view all papers, or whether most admins are limited to papers they created while platform owners can view everything.
- **AI grading accuracy** for Writing (Phase 2) — needs a validation plan against human raters.

---

## 12. Assumptions

- Currency is VND; prices set per paper by admins.
- One paper = one purchasable unit; no bundles in V1.
- English-only UI and content.
- Google is the only sign-in method for V1.
