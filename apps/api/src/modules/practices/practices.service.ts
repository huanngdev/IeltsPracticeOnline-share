import {
  practice,
  practiceAiImport,
  practiceAnswer,
  practiceAttempt,
  practicePdfAsset,
  practicePdfPage,
  practiceQuestion,
  practiceQuestionGroup,
  practiceSection,
  type Practice,
  type PracticeAttempt,
} from '@repo/db'
import {
  convertListeningRawScoreToBand,
  convertReadingRawScoreToBand,
  isAnswerCorrectAgainstAny,
  type AnswerComparisonMode,
  type ReadingModule,
} from '@repo/shared'
import {
  and,
  asc,
  count,
  countDistinct,
  desc,
  eq,
  inArray,
  isNotNull,
  lte,
  sql,
} from 'drizzle-orm'

import { getDb } from '../../infra/db'
import { formatListeningTranscript } from '../../infra/ai/openrouter-transcription'
import { getCachedValue, setCachedValue } from '../../infra/redis'
import {
  assertUploadThingFileUploaded,
  deleteUploadThingFiles,
} from '../../infra/uploadthing'

import {
  importListeningPracticeFromPdf,
  importReadingPracticeFromPdf,
  formatListeningTranscriptWithAi,
  transcribeListeningPracticeAudio,
  type ReadingPracticeImport,
} from './practices.ai'
import {
  invalidatePracticeCache,
  invalidatePracticeAnalyticsCache,
  practiceCacheKeys,
  readThroughPracticeCache,
} from './practices.cache'
import { invalidateProfilesForPractice } from '../profiles/profiles.service'
import {
  buildManagedPracticesPage,
  buildStudentPracticesPage,
} from './practices-list'
import { assertListeningContentPublishable } from './practices-listening'
import type {
  CreatePracticeInput,
  CreateReadingPracticeFromPdfInput,
  FormatListeningTranscriptInput,
  ImportListeningPracticeInput,
  ImportUploadedReadingPdfInput,
  ListeningContentInput,
  PracticesQuery,
  SaveListeningAudioInput,
  SaveStudentAttemptAnswersInput,
  StudentPracticesQuery,
  SubmitStudentAttemptInput,
  TranscribeListeningAudioInput,
  ReadingQuestionsDraftInput,
  UpdatePracticeSettingsInput,
} from './practices.schema'

type SavedQuestion = {
  id: string
  number: number
  answer: string
}

type SavedQuestionGroup = {
  id: string
  title: string
  questionType: string
  interactionType: string
  startQuestionNumber: number
  endQuestionNumber: number
  questions: SavedQuestion[]
}

type SavedSection = {
  id: string
  title: string
  questionGroups: SavedQuestionGroup[]
}

type ImportedPdfAssetInput = {
  fileName: string
  fileUrl: string
  uploadThingKey?: string | null
  pageCount?: number | null
}

type SavedPdfSource = {
  fileName: string
  fileUrl: string
  uploadThingKey: string
}

export type PracticeResultSnapshot = {
  version: 2
  questionNumbering?: 'global'
  practice: {
    id: string
    title: string
    skill: 'reading' | 'listening'
    readingModule: ReadingModule
  }
  attempt: {
    id: string
    status: 'submitted' | 'expired'
    startedAt: number
    expiresAt: number | null
    submittedAt: number
    durationSeconds: number
  }
  summary: {
    correctAnswers: number
    totalQuestions: number
    rawScore: number
    maxScore: number
    percentage: number
    estimatedBand: number | null
    bandEligible: boolean
  }
  sections: Array<{
    id: string
    title: string
    questions: Array<{
      id: string
      number: number
      prompt: string
      groupTitle: string
      questionType: string
      studentAnswer: string
      correctAnswer: string
      isCorrect: boolean
      pointsAwarded: number
      pointsPossible: number
      explanation: string | null
      evidenceQuote: string | null
    }>
  }>
}

function toPracticeResponse(
  createdPractice: Practice,
  totals?: {
    questions?: number
    sections?: number
    reviewCompleteness?: number
  },
) {
  return {
    id: createdPractice.id,
    title: createdPractice.title,
    description: createdPractice.description,
    skill: createdPractice.skill,
    readingModule: createdPractice.readingModule,
    status: createdPractice.status,
    difficulty: createdPractice.difficulty,
    isFree: createdPractice.isFree,
    priceVnd: createdPractice.priceVnd,
    timerSeconds: createdPractice.timerSeconds,
    publishedAt: createdPractice.publishedAt?.getTime() ?? null,
    questions: totals?.questions ?? 0,
    sections: totals?.sections ?? 0,
    attempts: 0,
    updatedAt: createdPractice.updatedAt.getTime(),
    reviewCompleteness: totals?.reviewCompleteness ?? 0,
    missingItems:
      createdPractice.skill === 'reading'
        ? ['Passages', 'Questions', 'Answer keys']
        : ['Audio files', 'Transcripts', 'Questions', 'Answer keys'],
  }
}

async function getPracticeTotalsById() {
  const db = getDb()
  const totals = await db
    .select({
      practiceId: practiceSection.practiceId,
      sections: countDistinct(practiceSection.id),
      questions: count(practiceQuestion.id),
    })
    .from(practiceSection)
    .leftJoin(
      practiceQuestionGroup,
      eq(practiceQuestionGroup.sectionId, practiceSection.id),
    )
    .leftJoin(
      practiceQuestion,
      eq(practiceQuestion.groupId, practiceQuestionGroup.id),
    )
    .groupBy(practiceSection.practiceId)

  return new Map(
    totals.map((item) => [
      item.practiceId,
      {
        sections: item.sections,
        questions: item.questions,
        reviewCompleteness: item.sections > 0 && item.questions > 0 ? 30 : 0,
      },
    ]),
  )
}

async function getCachedPractices() {
  return readThroughPracticeCache(practiceCacheKeys.list, async () => {
    const db = getDb()
    const [practices, totalsById] = await Promise.all([
      db.select().from(practice).orderBy(desc(practice.updatedAt)),
      getPracticeTotalsById(),
    ])

    return practices.map((item) =>
      toPracticeResponse(item, totalsById.get(item.id)),
    )
  })
}

export async function listPractices(query: PracticesQuery) {
  const practices = await getCachedPractices()
  return buildManagedPracticesPage(practices, query)
}

export async function listStudentPractices(
  query: StudentPracticesQuery,
  userId: string,
) {
  const db = getDb()
  await expireOverdueAttempts(userId)
  const [practices, attempts] = await Promise.all([
    getCachedPractices(),
    db
      .select({
        id: practiceAttempt.id,
        practiceId: practiceAttempt.practiceId,
        status: practiceAttempt.status,
        rawScore: practiceAttempt.rawScore,
        bandScore: practiceAttempt.bandScore,
        updatedAt: practiceAttempt.updatedAt,
      })
      .from(practiceAttempt)
      .where(eq(practiceAttempt.userId, userId))
      .orderBy(desc(practiceAttempt.updatedAt)),
  ])
  return buildStudentPracticesPage(practices, attempts, query)
}

export async function getStudentPracticeWorkspace(practiceId: string) {
  const foundPractice = await getPracticeDetail(practiceId)

  if (foundPractice.status !== 'published') {
    throw new Error('Practice was not found')
  }

  const baseWorkspace = {
    id: foundPractice.id,
    title: foundPractice.title,
    description: foundPractice.description,
    readingModule: foundPractice.readingModule,
    difficulty: foundPractice.difficulty,
    timerSeconds: foundPractice.timerSeconds,
  }
  const toStudentSection = (section: SavedSection) => ({
    id: section.id,
    title: section.title,
    questionGroups: section.questionGroups.map((group) => ({
      id: group.id,
      title: group.title,
      questionType: group.questionType,
      interactionType: group.interactionType,
      startQuestionNumber: group.startQuestionNumber,
      endQuestionNumber: group.endQuestionNumber,
      questions: group.questions.map((question) => ({
        id: question.id,
        number: question.number,
      })),
    })),
  })

  if (foundPractice.skill === 'listening') {
    const content = await getListeningContent(practiceId)
    if (!content.pdfSource) throw new Error('Practice PDF was not found')
    if (!content.audioSource) throw new Error('Practice audio was not found')

    return {
      ...baseWorkspace,
      skill: 'listening' as const,
      pdfSource: {
        fileName: content.pdfSource.fileName,
        fileUrl: content.pdfSource.fileUrl,
      },
      audioSource: {
        fileName: content.audioSource.fileName,
        fileUrl: content.audioSource.fileUrl,
        durationSeconds: content.audioSource.durationSeconds,
      },
      sections: content.sections.map(toStudentSection),
    }
  }

  const [questions, pdfSource] = await Promise.all([
    getReadingPracticeQuestions(practiceId),
    getReadingPdfSource(practiceId),
  ])
  if (!pdfSource) throw new Error('Practice PDF was not found')

  return {
    ...baseWorkspace,
    skill: 'reading' as const,
    pdfSource: {
      fileName: pdfSource.fileName,
      fileUrl: pdfSource.fileUrl,
    },
    sections: questions.sections.map((section) => ({
      id: section.id,
      title: section.title,
      questionGroups: section.questionGroups.map((group) => ({
        id: group.id,
        title: group.title,
        questionType: group.questionType,
        interactionType: group.interactionType,
        startQuestionNumber: group.startQuestionNumber,
        endQuestionNumber: group.endQuestionNumber,
        questions: group.questions.map((question) => ({
          id: question.id,
          number: question.number,
        })),
      })),
    })),
  }
}

function getAttemptDurationSeconds(startedAt: Date, endedAt: Date) {
  return Math.max(
    0,
    Math.floor((endedAt.getTime() - startedAt.getTime()) / 1000),
  )
}

async function expireOverdueAttempts(userId: string, attemptId?: string) {
  const db = getDb()
  const now = new Date()
  const conditions = [
    eq(practiceAttempt.userId, userId),
    eq(practiceAttempt.status, 'in_progress'),
    isNotNull(practiceAttempt.expiresAt),
    lte(practiceAttempt.expiresAt, now),
  ]

  if (attemptId) conditions.push(eq(practiceAttempt.id, attemptId))

  const overdueAttempts = await db
    .select()
    .from(practiceAttempt)
    .where(and(...conditions))

  await Promise.all(
    overdueAttempts.map(async (attempt) => {
      try {
        await gradeAndFinalizeAttempt(attempt, userId, [], now)
      } catch (error) {
        if (
          !(error instanceof Error) ||
          error.message !== 'Practice result is unavailable'
        ) {
          throw error
        }

        await db
          .update(practiceAttempt)
          .set({
            status: 'expired',
            submittedAt: now,
            durationSeconds: getAttemptDurationSeconds(
              attempt.startedAt,
              attempt.expiresAt ?? now,
            ),
            updatedAt: now,
          })
          .where(
            and(
              eq(practiceAttempt.id, attempt.id),
              eq(practiceAttempt.userId, userId),
              eq(practiceAttempt.status, 'in_progress'),
            ),
          )
        await Promise.all([
          invalidatePracticeAnalyticsCache(attempt.practiceId),
          invalidateProfilesForPractice(attempt.practiceId, userId),
        ])
      }
    }),
  )
}

export async function expireOverduePracticeAttempts(practiceId: string) {
  const db = getDb()
  const now = new Date()
  const overdueAttempts = await db
    .select()
    .from(practiceAttempt)
    .where(
      and(
        eq(practiceAttempt.practiceId, practiceId),
        eq(practiceAttempt.status, 'in_progress'),
        isNotNull(practiceAttempt.expiresAt),
        lte(practiceAttempt.expiresAt, now),
      ),
    )

  await Promise.all(
    overdueAttempts.map((attempt) =>
      expireOverdueAttempts(attempt.userId, attempt.id),
    ),
  )
}

async function getOwnedAttempt(attemptId: string, userId: string) {
  const db = getDb()
  const [attempt] = await db
    .select()
    .from(practiceAttempt)
    .where(
      and(
        eq(practiceAttempt.id, attemptId),
        eq(practiceAttempt.userId, userId),
      ),
    )
    .limit(1)

  if (!attempt) throw new Error('Practice attempt was not found')
  return attempt
}

async function assertPracticeAvailableToStudent(practiceId: string) {
  const [availablePractice] = await getDb()
    .select({ id: practice.id })
    .from(practice)
    .where(and(eq(practice.id, practiceId), eq(practice.status, 'published')))
    .limit(1)

  if (!availablePractice) {
    throw new Error('Practice attempt was not found')
  }
}

async function assertAttemptQuestionIds(
  practiceId: string,
  answers: SaveStudentAttemptAnswersInput['answers'],
) {
  if (answers.length === 0) return

  const questionIds = answers.map((answer) => answer.questionId)
  const db = getDb()
  const foundQuestions = await db
    .select({ id: practiceQuestion.id })
    .from(practiceQuestion)
    .innerJoin(
      practiceQuestionGroup,
      eq(practiceQuestion.groupId, practiceQuestionGroup.id),
    )
    .innerJoin(
      practiceSection,
      eq(practiceQuestionGroup.sectionId, practiceSection.id),
    )
    .where(
      and(
        eq(practiceSection.practiceId, practiceId),
        inArray(practiceQuestion.id, questionIds),
      ),
    )

  if (foundQuestions.length !== questionIds.length) {
    throw new Error('One or more answers do not belong to this practice')
  }
}

function getAcceptedAnswers(answerKey: unknown, acceptedAlternates: unknown) {
  const answers: string[] = []
  const primaryAnswer = getAnswerValue(answerKey)

  if (primaryAnswer.trim()) answers.push(primaryAnswer)
  if (Array.isArray(acceptedAlternates)) {
    answers.push(
      ...acceptedAlternates.filter(
        (answer): answer is string =>
          typeof answer === 'string' && answer.trim().length > 0,
      ),
    )
  }

  return answers
}

function isPracticeResultSnapshot(
  value: unknown,
): value is PracticeResultSnapshot {
  return (
    typeof value === 'object' &&
    value !== null &&
    'version' in value &&
    value.version === 2 &&
    'summary' in value &&
    'sections' in value &&
    Array.isArray(value.sections)
  )
}

export function normalizePracticeResultQuestionNumbers(
  snapshot: PracticeResultSnapshot,
  storedQuestions: Array<{ id: string; number: number }>,
) {
  if (snapshot.questionNumbering === 'global') return snapshot

  const numberByQuestionId = new Map(
    storedQuestions.map((question) => [question.id, question.number]),
  )

  return {
    ...snapshot,
    questionNumbering: 'global' as const,
    sections: snapshot.sections.map((section) => ({
      ...section,
      questions: section.questions.map((question) => ({
        ...question,
        number: numberByQuestionId.get(question.id) ?? question.number,
      })),
    })),
  }
}

async function ensureGlobalResultQuestionNumbers(
  attempt: PracticeAttempt,
  snapshot: PracticeResultSnapshot,
) {
  if (snapshot.questionNumbering === 'global') return snapshot

  const db = getDb()
  const storedQuestions = await db
    .select({ id: practiceQuestion.id, number: practiceQuestion.order })
    .from(practiceQuestion)
    .innerJoin(
      practiceQuestionGroup,
      eq(practiceQuestion.groupId, practiceQuestionGroup.id),
    )
    .innerJoin(
      practiceSection,
      eq(practiceQuestionGroup.sectionId, practiceSection.id),
    )
    .where(eq(practiceSection.practiceId, attempt.practiceId))
  const normalizedSnapshot = normalizePracticeResultQuestionNumbers(
    snapshot,
    storedQuestions,
  )

  await db
    .update(practiceAttempt)
    .set({ resultSnapshot: normalizedSnapshot })
    .where(eq(practiceAttempt.id, attempt.id))
  await Promise.all([
    invalidatePracticeAnalyticsCache(attempt.practiceId),
    invalidateProfilesForPractice(attempt.practiceId, attempt.userId),
  ])

  return normalizedSnapshot
}

async function buildAttemptGrade(
  attempt: PracticeAttempt,
  inputAnswers: SubmitStudentAttemptInput['answers'],
  finalizedAt: Date,
) {
  const db = getDb()
  const [foundPractice] = await db
    .select()
    .from(practice)
    .where(eq(practice.id, attempt.practiceId))
    .limit(1)

  if (!foundPractice) throw new Error('Practice was not found')

  const [questionRows, savedAnswers] = await Promise.all([
    db
      .select({
        sectionId: practiceSection.id,
        sectionTitle: practiceSection.title,
        sectionOrder: practiceSection.order,
        groupTitle: practiceQuestionGroup.title,
        groupOrder: practiceQuestionGroup.order,
        questionType: practiceQuestionGroup.questionType,
        questionId: practiceQuestion.id,
        questionNumber: practiceQuestion.order,
        prompt: practiceQuestion.prompt,
        answerKey: practiceQuestion.answerKey,
        acceptedAlternates: practiceQuestion.acceptedAlternates,
        points: practiceQuestion.points,
        explanation: practiceQuestion.explanation,
        evidenceQuote: practiceQuestion.evidenceQuote,
      })
      .from(practiceQuestion)
      .innerJoin(
        practiceQuestionGroup,
        eq(practiceQuestion.groupId, practiceQuestionGroup.id),
      )
      .innerJoin(
        practiceSection,
        eq(practiceQuestionGroup.sectionId, practiceSection.id),
      )
      .where(eq(practiceSection.practiceId, attempt.practiceId))
      .orderBy(
        asc(practiceSection.order),
        asc(practiceQuestionGroup.order),
        asc(practiceQuestion.order),
      ),
    db
      .select({
        questionId: practiceAnswer.questionId,
        response: practiceAnswer.response,
      })
      .from(practiceAnswer)
      .where(eq(practiceAnswer.attemptId, attempt.id)),
  ])

  if (questionRows.length === 0) {
    throw new Error('Practice result is unavailable')
  }

  const responseByQuestion = new Map<string, string>()
  for (const answer of savedAnswers) {
    if (typeof answer.response === 'string') {
      responseByQuestion.set(answer.questionId, answer.response)
    }
  }
  for (const answer of inputAnswers) {
    responseByQuestion.set(answer.questionId, answer.response)
  }

  const status: PracticeResultSnapshot['attempt']['status'] =
    attempt.status === 'expired' ||
    (attempt.status === 'in_progress' &&
      attempt.expiresAt !== null &&
      attempt.expiresAt <= finalizedAt)
      ? 'expired'
      : 'submitted'
  const submittedAt = attempt.submittedAt ?? finalizedAt
  const endedAt =
    status === 'expired' && attempt.expiresAt ? attempt.expiresAt : submittedAt
  const durationSeconds = getAttemptDurationSeconds(attempt.startedAt, endedAt)
  const sections: PracticeResultSnapshot['sections'] = []
  const sectionById = new Map<
    string,
    PracticeResultSnapshot['sections'][number]
  >()
  const gradedAnswers: Array<{
    id: string
    questionId: string
    response: string
    isCorrect: boolean
    pointsAwarded: number
  }> = []
  let correctAnswers = 0
  let rawScore = 0
  let maxScore = 0
  let allQuestionsGradable = true

  for (const question of questionRows) {
    const acceptedAnswers = getAcceptedAnswers(
      question.answerKey,
      question.acceptedAlternates,
    )
    const studentAnswer = responseByQuestion.get(question.questionId) ?? ''
    const comparisonMode: AnswerComparisonMode =
      question.questionType === 'multiple_choice_multiple'
        ? 'unordered-set'
        : 'single'
    const isCorrect =
      acceptedAnswers.length > 0 &&
      isAnswerCorrectAgainstAny(studentAnswer, acceptedAnswers, {
        mode: comparisonMode,
      })
    const pointsAwarded = isCorrect ? question.points : 0
    const number = question.questionNumber

    correctAnswers += isCorrect ? 1 : 0
    rawScore += pointsAwarded
    maxScore += question.points
    allQuestionsGradable &&= acceptedAnswers.length > 0

    let section = sectionById.get(question.sectionId)
    if (!section) {
      section = {
        id: question.sectionId,
        title: question.sectionTitle,
        questions: [],
      }
      sectionById.set(question.sectionId, section)
      sections.push(section)
    }

    section.questions.push({
      id: question.questionId,
      number,
      prompt: question.prompt,
      groupTitle: question.groupTitle,
      questionType: question.questionType,
      studentAnswer,
      correctAnswer: acceptedAnswers[0] ?? '',
      isCorrect,
      pointsAwarded,
      pointsPossible: question.points,
      explanation: question.explanation,
      evidenceQuote: question.evidenceQuote,
    })
    gradedAnswers.push({
      id: crypto.randomUUID(),
      questionId: question.questionId,
      response: studentAnswer,
      isCorrect,
      pointsAwarded,
    })
  }

  const bandEligible =
    questionRows.length === 40 &&
    questionRows.every((question) => question.points === 1) &&
    allQuestionsGradable
  const estimatedBand = bandEligible
    ? foundPractice.skill === 'reading'
      ? convertReadingRawScoreToBand(
          rawScore,
          foundPractice.readingModule as ReadingModule,
        )
      : convertListeningRawScoreToBand(rawScore)
    : null
  const percentage =
    maxScore === 0 ? 0 : Math.round((rawScore / maxScore) * 1000) / 10
  const snapshot: PracticeResultSnapshot = {
    version: 2,
    questionNumbering: 'global',
    practice: {
      id: foundPractice.id,
      title: foundPractice.title,
      skill: foundPractice.skill,
      readingModule: foundPractice.readingModule,
    },
    attempt: {
      id: attempt.id,
      status,
      startedAt: attempt.startedAt.getTime(),
      expiresAt: attempt.expiresAt?.getTime() ?? null,
      submittedAt: submittedAt.getTime(),
      durationSeconds,
    },
    summary: {
      correctAnswers,
      totalQuestions: questionRows.length,
      rawScore,
      maxScore,
      percentage,
      estimatedBand,
      bandEligible,
    },
    sections,
  }

  return { snapshot, gradedAnswers }
}

async function gradeAndFinalizeAttempt(
  attempt: PracticeAttempt,
  userId: string,
  inputAnswers: SubmitStudentAttemptInput['answers'],
  finalizedAt = new Date(),
) {
  if (isPracticeResultSnapshot(attempt.resultSnapshot)) {
    return ensureGlobalResultQuestionNumbers(attempt, attempt.resultSnapshot)
  }

  const { snapshot, gradedAnswers } = await buildAttemptGrade(
    attempt,
    inputAnswers,
    finalizedAt,
  )
  const db = getDb()
  const storedAnswers = JSON.stringify(gradedAnswers)
  const storedSnapshot = JSON.stringify(snapshot)
  const bandScore = snapshot.summary.estimatedBand?.toString() ?? null

  if (attempt.status === 'in_progress') {
    await db.execute(sql`
      WITH finalized_attempt AS (
        UPDATE practice_attempt
        SET
          status = CAST(${snapshot.attempt.status} AS practice_attempt_status),
          submitted_at = ${new Date(snapshot.attempt.submittedAt)},
          raw_score = ${snapshot.summary.rawScore},
          band_score = ${bandScore},
          duration_seconds = ${snapshot.attempt.durationSeconds},
          result_snapshot = ${storedSnapshot}::jsonb,
          updated_at = ${finalizedAt}
        WHERE id = ${attempt.id}
          AND user_id = ${userId}
          AND status = 'in_progress'
        RETURNING id
      ), incoming AS (
        SELECT *
        FROM jsonb_to_recordset(${storedAnswers}::jsonb)
          AS answer(id text, "questionId" text, response text, "isCorrect" boolean, "pointsAwarded" integer)
      )
      INSERT INTO practice_answer (
        id, attempt_id, question_id, response, is_correct, points_awarded,
        created_at, updated_at
      )
      SELECT
        incoming.id,
        finalized_attempt.id,
        incoming."questionId",
        to_jsonb(incoming.response),
        incoming."isCorrect",
        incoming."pointsAwarded",
        ${finalizedAt},
        ${finalizedAt}
      FROM finalized_attempt
      CROSS JOIN incoming
      ON CONFLICT (attempt_id, question_id) DO UPDATE SET
        response = EXCLUDED.response,
        is_correct = EXCLUDED.is_correct,
        points_awarded = EXCLUDED.points_awarded,
        updated_at = EXCLUDED.updated_at
    `)
  } else {
    await db.execute(sql`
      WITH reconciled_attempt AS (
        UPDATE practice_attempt
        SET
          raw_score = ${snapshot.summary.rawScore},
          band_score = ${bandScore},
          duration_seconds = ${snapshot.attempt.durationSeconds},
          result_snapshot = ${storedSnapshot}::jsonb,
          updated_at = ${finalizedAt}
        WHERE id = ${attempt.id}
          AND user_id = ${userId}
          AND status <> 'in_progress'
          AND result_snapshot IS NULL
        RETURNING id
      ), incoming AS (
        SELECT *
        FROM jsonb_to_recordset(${storedAnswers}::jsonb)
          AS answer(id text, "questionId" text, response text, "isCorrect" boolean, "pointsAwarded" integer)
      )
      INSERT INTO practice_answer (
        id, attempt_id, question_id, response, is_correct, points_awarded,
        created_at, updated_at
      )
      SELECT
        incoming.id,
        reconciled_attempt.id,
        incoming."questionId",
        to_jsonb(incoming.response),
        incoming."isCorrect",
        incoming."pointsAwarded",
        ${finalizedAt},
        ${finalizedAt}
      FROM reconciled_attempt
      CROSS JOIN incoming
      ON CONFLICT (attempt_id, question_id) DO UPDATE SET
        response = EXCLUDED.response,
        is_correct = EXCLUDED.is_correct,
        points_awarded = EXCLUDED.points_awarded,
        updated_at = EXCLUDED.updated_at
    `)
  }

  const currentAttempt = await getOwnedAttempt(attempt.id, userId)
  if (!isPracticeResultSnapshot(currentAttempt.resultSnapshot)) {
    throw new Error('Practice result is unavailable')
  }

  await Promise.all([
    invalidatePracticeAnalyticsCache(attempt.practiceId),
    invalidateProfilesForPractice(attempt.practiceId, userId),
  ])
  return currentAttempt.resultSnapshot
}

async function getStudentAttemptResponse(attemptId: string, userId: string) {
  const attempt = await getOwnedAttempt(attemptId, userId)
  const db = getDb()
  const savedAnswers = await db
    .select({
      questionId: practiceAnswer.questionId,
      response: practiceAnswer.response,
    })
    .from(practiceAnswer)
    .where(eq(practiceAnswer.attemptId, attempt.id))
  const answers = Object.fromEntries(
    savedAnswers.flatMap((answer) =>
      typeof answer.response === 'string'
        ? [[answer.questionId, answer.response]]
        : [],
    ),
  )

  return {
    id: attempt.id,
    status: attempt.status,
    startedAt: attempt.startedAt.getTime(),
    expiresAt: attempt.expiresAt?.getTime() ?? null,
    submittedAt: attempt.submittedAt?.getTime() ?? null,
    serverTime: Date.now(),
    answers,
  }
}

export async function startStudentPracticeAttempt(
  practiceId: string,
  userId: string,
) {
  const workspace = await getStudentPracticeWorkspace(practiceId)
  const db = getDb()
  await expireOverdueAttempts(userId)

  const [activeAttempt] = await db
    .select()
    .from(practiceAttempt)
    .where(
      and(
        eq(practiceAttempt.userId, userId),
        eq(practiceAttempt.practiceId, practiceId),
        eq(practiceAttempt.status, 'in_progress'),
      ),
    )
    .limit(1)

  if (activeAttempt) {
    return getStudentAttemptResponse(activeAttempt.id, userId)
  }

  const now = new Date()
  const attemptId = crypto.randomUUID()
  const expiresAt = workspace.timerSeconds
    ? new Date(now.getTime() + workspace.timerSeconds * 1000)
    : null
  const inserted = await db
    .insert(practiceAttempt)
    .values({
      id: attemptId,
      userId,
      practiceId,
      mode: 'practice',
      status: 'in_progress',
      startedAt: now,
      expiresAt,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing()
    .returning({ id: practiceAttempt.id })

  if (inserted[0]) {
    await Promise.all([
      invalidatePracticeAnalyticsCache(practiceId),
      invalidateProfilesForPractice(practiceId, userId),
    ])
    return getStudentAttemptResponse(inserted[0].id, userId)
  }

  const [concurrentAttempt] = await db
    .select({ id: practiceAttempt.id })
    .from(practiceAttempt)
    .where(
      and(
        eq(practiceAttempt.userId, userId),
        eq(practiceAttempt.practiceId, practiceId),
        eq(practiceAttempt.status, 'in_progress'),
      ),
    )
    .limit(1)

  if (!concurrentAttempt)
    throw new Error('Practice attempt could not be started')
  return getStudentAttemptResponse(concurrentAttempt.id, userId)
}

function toStoredAnswers(answers: SaveStudentAttemptAnswersInput['answers']) {
  return answers.map((answer) => ({
    id: crypto.randomUUID(),
    questionId: answer.questionId,
    response: answer.response,
  }))
}

export async function saveStudentPracticeAnswers(
  attemptId: string,
  userId: string,
  input: SaveStudentAttemptAnswersInput,
) {
  await expireOverdueAttempts(userId, attemptId)
  const attempt = await getOwnedAttempt(attemptId, userId)
  await assertPracticeAvailableToStudent(attempt.practiceId)

  if (attempt.status !== 'in_progress') {
    throw new Error('Practice attempt has ended')
  }

  await assertAttemptQuestionIds(attempt.practiceId, input.answers)

  const db = getDb()
  const now = new Date()
  const storedAnswers = JSON.stringify(toStoredAnswers(input.answers))
  await db.execute(sql`
    WITH active_attempt AS (
      SELECT id
      FROM practice_attempt
      WHERE id = ${attemptId}
        AND user_id = ${userId}
        AND status = 'in_progress'
        AND (expires_at IS NULL OR expires_at > ${now})
    ), incoming AS (
      SELECT *
      FROM jsonb_to_recordset(${storedAnswers}::jsonb)
        AS answer(id text, "questionId" text, response text)
    )
    INSERT INTO practice_answer (
      id, attempt_id, question_id, response, created_at, updated_at
    )
    SELECT
      incoming.id,
      active_attempt.id,
      incoming."questionId",
      to_jsonb(incoming.response),
      ${now},
      ${now}
    FROM active_attempt
    CROSS JOIN incoming
    ON CONFLICT (attempt_id, question_id) DO UPDATE SET
      response = EXCLUDED.response,
      updated_at = EXCLUDED.updated_at
  `)

  await expireOverdueAttempts(userId, attemptId)
  const currentAttempt = await getOwnedAttempt(attemptId, userId)
  if (currentAttempt.status !== 'in_progress') {
    throw new Error('Practice attempt has ended')
  }

  return { savedAt: now.getTime() }
}

export async function submitStudentPracticeAttempt(
  attemptId: string,
  userId: string,
  input: SubmitStudentAttemptInput,
) {
  const attempt = await getOwnedAttempt(attemptId, userId)
  await assertPracticeAvailableToStudent(attempt.practiceId)

  if (attempt.status !== 'in_progress') {
    await gradeAndFinalizeAttempt(attempt, userId, [])
    return getStudentAttemptResponse(attemptId, userId)
  }

  await assertAttemptQuestionIds(attempt.practiceId, input.answers)
  await gradeAndFinalizeAttempt(attempt, userId, input.answers)

  return getStudentAttemptResponse(attemptId, userId)
}

export async function getStudentPracticeResult(
  attemptId: string,
  userId: string,
) {
  let attempt = await getOwnedAttempt(attemptId, userId)
  await assertPracticeAvailableToStudent(attempt.practiceId)

  if (attempt.status === 'in_progress') {
    await expireOverdueAttempts(userId, attemptId)
    attempt = await getOwnedAttempt(attemptId, userId)
  }

  if (attempt.status === 'in_progress') {
    throw new Error('Practice attempt is still active')
  }

  const result = await gradeAndFinalizeAttempt(attempt, userId, [])
  const content =
    result.practice.skill === 'reading'
      ? await getReadingPdfSource(result.practice.id).then((pdfSource) => ({
          pdfSource,
          listeningReview: undefined,
        }))
      : await getListeningContent(result.practice.id).then(
          (listeningContent) => ({
            pdfSource: listeningContent.pdfSource,
            listeningReview: {
              transcriptText: listeningContent.transcriptText,
              audioSource: listeningContent.audioSource
                ? {
                    fileName: listeningContent.audioSource.fileName,
                    fileUrl: listeningContent.audioSource.fileUrl,
                    durationSeconds:
                      listeningContent.audioSource.durationSeconds,
                  }
                : null,
            },
          }),
        )

  return {
    ...result,
    pdfSource: content.pdfSource
      ? {
          fileName: content.pdfSource.fileName,
          fileUrl: content.pdfSource.fileUrl,
        }
      : null,
    listeningReview: content.listeningReview,
  }
}

async function getPracticeTotals(practiceId: string) {
  const totalsById = await getPracticeTotalsById()
  return totalsById.get(practiceId)
}

export async function getPracticeDetail(practiceId: string) {
  return readThroughPracticeCache(
    practiceCacheKeys.detail(practiceId),
    async () => {
      const db = getDb()
      const [foundPractice] = await db
        .select()
        .from(practice)
        .where(eq(practice.id, practiceId))
        .limit(1)

      if (!foundPractice) {
        throw new Error('Practice was not found')
      }

      return toPracticeResponse(
        foundPractice,
        await getPracticeTotals(foundPractice.id),
      )
    },
  )
}

export async function updatePracticeSettings({
  practiceId,
  input,
}: {
  practiceId: string
  input: UpdatePracticeSettingsInput
}) {
  const db = getDb()
  const [existingPractice] = await db
    .select()
    .from(practice)
    .where(eq(practice.id, practiceId))
    .limit(1)

  if (!existingPractice) {
    throw new Error('Practice was not found')
  }

  if (input.status === 'published') {
    const source = await getLatestPdfAsset(practiceId)
    if (!source) throw new Error('Add and save a PDF before publishing')

    if (existingPractice.skill === 'reading') {
      const questions = await loadReadingPracticeQuestions(practiceId)
      const answerValues = questions.sections.flatMap((section) =>
        section.questionGroups.flatMap((group) =>
          group.questions.map((question) => question.answer.trim()),
        ),
      )
      if (answerValues.length === 0) {
        throw new Error('Generate and save questions before publishing')
      }
      if (answerValues.some((answer) => answer.length === 0)) {
        throw new Error('Complete every answer key before publishing')
      }
    } else {
      const listeningContent = await loadListeningContent(practiceId)
      if (listeningContent.sections.length === 0) {
        throw new Error('Generate and save questions before publishing')
      }
      const questionPoints = await db
        .select({ points: practiceQuestion.points })
        .from(practiceQuestion)
        .innerJoin(
          practiceQuestionGroup,
          eq(practiceQuestion.groupId, practiceQuestionGroup.id),
        )
        .innerJoin(
          practiceSection,
          eq(practiceQuestionGroup.sectionId, practiceSection.id),
        )
        .where(eq(practiceSection.practiceId, practiceId))

      assertListeningContentPublishable(
        listeningContent,
        questionPoints.map((question) => question.points),
      )
    }
  }

  const now = new Date()
  const [updatedPractice] = await db
    .update(practice)
    .set({
      title: input.title,
      description: input.description,
      difficulty: input.difficulty,
      readingModule: input.readingModule,
      isFree: input.isFree,
      priceVnd: input.isFree ? 0 : input.priceVnd,
      timerSeconds: input.timerSeconds,
      status: input.status,
      publishedAt:
        input.status === 'published'
          ? (existingPractice.publishedAt ?? now)
          : input.status === 'archived'
            ? existingPractice.publishedAt
            : null,
      archivedAt:
        input.status === 'archived'
          ? (existingPractice.archivedAt ?? now)
          : null,
      updatedAt: now,
    })
    .where(eq(practice.id, practiceId))
    .returning()

  if (!updatedPractice) {
    throw new Error('Practice settings were not saved')
  }

  await Promise.all([
    invalidatePracticeCache(practiceId),
    invalidateProfilesForPractice(practiceId),
  ])
  return toPracticeResponse(
    updatedPractice,
    await getPracticeTotals(practiceId),
  )
}

function toReadingImportResponse({
  model,
  confidence,
  sections,
}: {
  model: string
  confidence: number
  sections: SavedSection[]
}) {
  return {
    model,
    confidence,
    sections,
  }
}

function getAnswerValue(answerKey: unknown) {
  if (
    answerKey &&
    typeof answerKey === 'object' &&
    'value' in answerKey &&
    typeof answerKey.value === 'string'
  ) {
    return answerKey.value
  }

  return ''
}

function toQuestionRangeTitle(start: number, end: number) {
  return start === end ? `Question ${start}` : `Questions ${start}-${end}`
}

async function getLatestPdfAsset(practiceId: string) {
  const db = getDb()
  const [asset] = await db
    .select()
    .from(practicePdfAsset)
    .where(eq(practicePdfAsset.practiceId, practiceId))
    .orderBy(desc(practicePdfAsset.createdAt))
    .limit(1)

  return asset ?? null
}

async function deleteUploadThingFile(uploadThingKey: string | null) {
  if (!uploadThingKey) return

  await deleteUploadThingFiles(uploadThingKey)
}

async function assertReadingPractice(practiceId: string) {
  const db = getDb()
  const [existingPractice] = await db
    .select()
    .from(practice)
    .where(eq(practice.id, practiceId))
    .limit(1)

  if (!existingPractice) {
    throw new Error('Practice was not found')
  }

  if (existingPractice.skill !== 'reading') {
    throw new Error('PDF import is only available for reading practices')
  }

  return existingPractice
}

async function assertListeningPractice(practiceId: string) {
  const db = getDb()
  const [existingPractice] = await db
    .select()
    .from(practice)
    .where(eq(practice.id, practiceId))
    .limit(1)

  if (!existingPractice) throw new Error('Practice was not found')
  if (existingPractice.skill !== 'listening') {
    throw new Error(
      'Listening content is only available for Listening practices',
    )
  }

  return existingPractice
}

export async function createPracticeDraft(
  input: CreatePracticeInput,
  createdBy: string,
) {
  const db = getDb()
  const now = new Date()
  const [createdPractice] = await db
    .insert(practice)
    .values({
      id: crypto.randomUUID(),
      title: input.title,
      description: input.description,
      skill: input.skill,
      readingModule: input.readingModule,
      difficulty: input.difficulty,
      status: 'draft',
      isFree: input.isFree,
      priceVnd: input.priceVnd,
      timerSeconds: input.timerSeconds ?? null,
      createdBy,
      createdAt: now,
      updatedAt: now,
    })
    .returning()

  if (!createdPractice) {
    throw new Error('Practice draft was not created')
  }

  await Promise.all([
    invalidatePracticeCache(createdPractice.id),
    invalidateProfilesForPractice(createdPractice.id),
  ])

  return toPracticeResponse(createdPractice)
}

async function saveReadingImportForPractice({
  practiceId,
  importedPractice,
  model,
  asset,
  pages = [],
  replaceExisting,
  now = new Date(),
}: {
  practiceId: string
  importedPractice: ReadingPracticeImport
  model: string
  asset: ImportedPdfAssetInput
  pages?: CreateReadingPracticeFromPdfInput['pages']
  replaceExisting: boolean
  now?: Date
}) {
  const db = getDb()

  if (replaceExisting) {
    const existingAsset = await getLatestPdfAsset(practiceId)

    if (
      existingAsset?.uploadThingKey &&
      existingAsset.uploadThingKey !== asset.uploadThingKey
    ) {
      await deleteUploadThingFile(existingAsset.uploadThingKey)
    }

    await db
      .delete(practicePdfAsset)
      .where(eq(practicePdfAsset.practiceId, practiceId))
    await db
      .delete(practiceAiImport)
      .where(eq(practiceAiImport.practiceId, practiceId))
    await db
      .delete(practiceSection)
      .where(eq(practiceSection.practiceId, practiceId))
  }

  const assetId = crypto.randomUUID()
  await db.insert(practicePdfAsset).values({
    id: assetId,
    practiceId,
    uploadThingKey: asset.uploadThingKey ?? null,
    fileUrl: asset.fileUrl,
    fileName: asset.fileName,
    pageCount: asset.pageCount ?? (pages.length || null),
    processingStatus: 'completed',
    createdAt: now,
    updatedAt: now,
  })

  if (pages.length > 0) {
    await db.insert(practicePdfPage).values(
      pages.map((page) => ({
        id: crypto.randomUUID(),
        assetId,
        pageNumber: page.pageNumber,
        previewImageUrl: page.previewImageUrl ?? null,
        extractedText: page.extractedText,
        width: page.width ?? null,
        height: page.height ?? null,
        createdAt: now,
        updatedAt: now,
      })),
    )
  }

  await db.insert(practiceAiImport).values({
    id: crypto.randomUUID(),
    practiceId,
    model,
    status: 'completed',
    confidence: importedPractice.confidence,
    rawOutput: importedPractice,
    createdAt: now,
    updatedAt: now,
  })

  let questionCount = 0
  const savedSections: SavedSection[] = []

  for (const [sectionIndex, section] of importedPractice.sections.entries()) {
    const sectionId = crypto.randomUUID()
    await db.insert(practiceSection).values({
      id: sectionId,
      practiceId,
      order: sectionIndex + 1,
      title: section.title,
      instructions: '',
      passageText: '',
      createdAt: now,
      updatedAt: now,
    })

    const savedGroups: SavedQuestionGroup[] = []

    for (const [groupIndex, group] of section.questionGroups.entries()) {
      const groupId = crypto.randomUUID()
      const startQuestionNumber = Math.min(
        group.startQuestionNumber,
        group.endQuestionNumber,
      )
      const endQuestionNumber = Math.max(
        group.startQuestionNumber,
        group.endQuestionNumber,
      )

      await db.insert(practiceQuestionGroup).values({
        id: groupId,
        sectionId,
        order: groupIndex + 1,
        title:
          group.title ||
          toQuestionRangeTitle(startQuestionNumber, endQuestionNumber),
        instructions: '',
        startQuestionNumber,
        endQuestionNumber,
        questionType: group.questionType,
        interactionType: group.interactionType,
        createdAt: now,
        updatedAt: now,
      })

      const savedQuestions: SavedQuestion[] = []
      const answersByNumber = new Map(
        group.answers.map((answer) => [answer.number, answer.answer]),
      )

      for (
        let questionNumber = startQuestionNumber;
        questionNumber <= endQuestionNumber;
        questionNumber += 1
      ) {
        const questionId = crypto.randomUUID()
        const answer = answersByNumber.get(questionNumber) ?? ''

        await db.insert(practiceQuestion).values({
          id: questionId,
          groupId,
          order: questionNumber,
          prompt: '',
          options: null,
          answerKey: { value: answer },
          createdAt: now,
          updatedAt: now,
        })

        savedQuestions.push({
          id: questionId,
          number: questionNumber,
          answer,
        })

        questionCount += 1
      }

      savedGroups.push({
        id: groupId,
        title:
          group.title ||
          toQuestionRangeTitle(startQuestionNumber, endQuestionNumber),
        questionType: group.questionType,
        interactionType: group.interactionType,
        startQuestionNumber,
        endQuestionNumber,
        questions: savedQuestions,
      })
    }

    savedSections.push({
      id: sectionId,
      title: section.title,
      questionGroups: savedGroups,
    })
  }

  await db
    .update(practice)
    .set({
      updatedAt: now,
    })
    .where(eq(practice.id, practiceId))

  await invalidatePracticeCache(practiceId)

  return {
    questionCount,
    sections: savedSections,
  }
}

export async function createReadingPracticeDraftFromPdf(
  input: CreateReadingPracticeFromPdfInput,
  createdBy: string,
) {
  await assertUploadThingFileUploaded({ ...input, kind: 'pdf' })
  const importedPractice = await importReadingPracticeFromPdf(input)
  const db = getDb()
  const now = new Date()
  const practiceId = crypto.randomUUID()

  const [createdPractice] = await db
    .insert(practice)
    .values({
      id: practiceId,
      title: importedPractice.practice.title,
      description: importedPractice.practice.description,
      skill: 'reading',
      difficulty: input.difficulty,
      status: 'draft',
      isFree: true,
      priceVnd: 0,
      timerSeconds: 3600,
      createdBy,
      createdAt: now,
      updatedAt: now,
    })
    .returning()

  if (!createdPractice) {
    throw new Error('Reading practice draft was not created')
  }

  const savedImport = await saveReadingImportForPractice({
    practiceId,
    importedPractice: importedPractice.practice,
    model: importedPractice.model,
    asset: {
      fileUrl: input.fileUrl,
      fileName: input.fileName,
      uploadThingKey: input.uploadThingKey ?? null,
      pageCount: input.pageCount ?? (input.pages.length || null),
    },
    pages: input.pages,
    replaceExisting: false,
    now,
  })

  return toPracticeResponse(createdPractice, {
    questions: savedImport.questionCount,
    sections: importedPractice.practice.sections.length,
    reviewCompleteness:
      importedPractice.practice.confidence >= 80 &&
      savedImport.questionCount > 0
        ? 30
        : 15,
  })
}

export async function previewUploadedReadingPdfForPractice({
  practiceId,
  input,
}: {
  practiceId: string
  input: ImportUploadedReadingPdfInput
}) {
  const existingPractice = await assertReadingPractice(practiceId)
  await assertUploadThingFileUploaded({
    ...input,
    kind: 'pdf',
  })
  const importedPractice = await importReadingPracticeFromPdf({
    fileUrl: input.fileUrl,
    fileName: input.fileName,
    uploadThingKey: input.uploadThingKey,
    pageCount: input.pageCount,
    difficulty: existingPractice.difficulty,
    pages: [],
  })

  return toReadingImportResponse({
    model: importedPractice.model,
    confidence: importedPractice.practice.confidence,
    sections: importedPractice.practice.sections.map((section) => ({
      id: crypto.randomUUID(),
      title: section.title,
      questionGroups: section.questionGroups.map((group) => {
        const answersByNumber = new Map(
          group.answers.map((answer) => [answer.number, answer.answer]),
        )

        return {
          id: crypto.randomUUID(),
          title: group.title,
          questionType: group.questionType,
          interactionType: group.interactionType,
          startQuestionNumber: group.startQuestionNumber,
          endQuestionNumber: group.endQuestionNumber,
          questions: Array.from(
            {
              length: group.endQuestionNumber - group.startQuestionNumber + 1,
            },
            (_, index) => {
              const number = group.startQuestionNumber + index

              return {
                id: crypto.randomUUID(),
                number,
                answer: answersByNumber.get(number) ?? '',
              }
            },
          ),
        }
      }),
    })),
  })
}

export async function getReadingPdfSource(practiceId: string) {
  return readThroughPracticeCache(
    practiceCacheKeys.pdfSource(practiceId),
    async () => {
      await assertReadingPractice(practiceId)
      const asset = await getLatestPdfAsset(practiceId)

      if (!asset?.uploadThingKey) {
        return null
      }

      return {
        fileName: asset.fileName,
        fileUrl: asset.fileUrl,
        uploadThingKey: asset.uploadThingKey,
      }
    },
  )
}

export async function replaceReadingPdfSource({
  practiceId,
  source,
}: {
  practiceId: string
  source: SavedPdfSource
}) {
  await assertReadingPractice(practiceId)
  await assertUploadThingFileUploaded({
    ...source,
    kind: 'pdf',
  })

  const db = getDb()
  const now = new Date()
  const existingAsset = await getLatestPdfAsset(practiceId)

  try {
    await db.execute(sql`
      WITH deleted_pdf AS (
        DELETE FROM practice_pdf_asset WHERE practice_id = ${practiceId}
      ), deleted_import AS (
        DELETE FROM practice_ai_import WHERE practice_id = ${practiceId}
      ), deleted_sections AS (
        DELETE FROM practice_section WHERE practice_id = ${practiceId}
      ), inserted_pdf AS (
        INSERT INTO practice_pdf_asset (
          id, practice_id, uploadthing_key, file_url, file_name,
          processing_status, created_at, updated_at
        ) VALUES (
          ${crypto.randomUUID()}, ${practiceId}, ${source.uploadThingKey},
          ${source.fileUrl}, ${source.fileName}, 'pending', ${now}, ${now}
        )
        RETURNING id
      )
      UPDATE practice SET updated_at = ${now}
      WHERE id = ${practiceId}
    `)
  } catch (error) {
    if (existingAsset?.uploadThingKey !== source.uploadThingKey) {
      await deleteUploadThingFile(source.uploadThingKey)
    }
    throw error
  }

  if (
    existingAsset?.uploadThingKey &&
    existingAsset.uploadThingKey !== source.uploadThingKey
  ) {
    await deleteUploadThingFile(existingAsset.uploadThingKey)
  }

  await invalidatePracticeCache(practiceId)

  return source
}

export async function deleteReadingPdfSource(practiceId: string) {
  await assertReadingPractice(practiceId)

  const db = getDb()
  const existingAsset = await getLatestPdfAsset(practiceId)

  if (existingAsset?.uploadThingKey) {
    await deleteUploadThingFile(existingAsset.uploadThingKey)
  }

  const now = new Date()
  await db
    .delete(practicePdfAsset)
    .where(eq(practicePdfAsset.practiceId, practiceId))
  await db
    .delete(practiceAiImport)
    .where(eq(practiceAiImport.practiceId, practiceId))
  await db
    .delete(practiceSection)
    .where(eq(practiceSection.practiceId, practiceId))
  await db
    .update(practice)
    .set({ updatedAt: now })
    .where(eq(practice.id, practiceId))

  await invalidatePracticeCache(practiceId)

  return {
    deleted: true,
  }
}

export async function getReadingPracticeQuestions(practiceId: string) {
  return readThroughPracticeCache(practiceCacheKeys.questions(practiceId), () =>
    loadReadingPracticeQuestions(practiceId),
  )
}

function getQuestionStructureSignature(input: {
  sections: Array<{
    id: string
    title: string
    questionGroups: Array<{
      id: string
      title: string
      questionType: string
      interactionType: string
      startQuestionNumber: number
      endQuestionNumber: number
      questions: Array<{ id: string; number: number }>
    }>
  }>
}) {
  return JSON.stringify(
    input.sections.map((section) => ({
      id: section.id,
      title: section.title,
      questionGroups: section.questionGroups.map((group) => ({
        id: group.id,
        title: group.title,
        questionType: group.questionType,
        interactionType: group.interactionType,
        startQuestionNumber: group.startQuestionNumber,
        endQuestionNumber: group.endQuestionNumber,
        questions: group.questions.map((question) => ({
          id: question.id,
          number: question.number,
        })),
      })),
    })),
  )
}

export async function replaceReadingPracticeQuestions({
  practiceId,
  input,
}: {
  practiceId: string
  input: ReadingQuestionsDraftInput
}) {
  await assertReadingPractice(practiceId)

  const db = getDb()
  const now = new Date()
  const existingQuestions = await loadReadingPracticeQuestions(practiceId)

  if (
    getQuestionStructureSignature(existingQuestions) ===
    getQuestionStructureSignature(input)
  ) {
    for (const section of input.sections) {
      for (const group of section.questionGroups) {
        for (const question of group.questions) {
          await db
            .update(practiceQuestion)
            .set({
              answerKey: { value: question.answer },
              updatedAt: now,
            })
            .where(eq(practiceQuestion.id, question.id))
        }
      }
    }

    await db
      .update(practice)
      .set({ updatedAt: now })
      .where(eq(practice.id, practiceId))

    await invalidatePracticeCache(practiceId)
    return input
  }

  await db
    .delete(practiceAiImport)
    .where(eq(practiceAiImport.practiceId, practiceId))
  await db
    .delete(practiceSection)
    .where(eq(practiceSection.practiceId, practiceId))

  if (input.sections.length > 0) {
    await db.insert(practiceAiImport).values({
      id: crypto.randomUUID(),
      practiceId,
      model: input.model || 'teacher-edited',
      status: 'completed',
      confidence: input.confidence,
      rawOutput: input,
      createdAt: now,
      updatedAt: now,
    })
  }

  const savedSections: SavedSection[] = []

  for (const [sectionIndex, section] of input.sections.entries()) {
    const sectionId = crypto.randomUUID()
    await db.insert(practiceSection).values({
      id: sectionId,
      practiceId,
      order: sectionIndex + 1,
      title: section.title,
      instructions: '',
      passageText: '',
      createdAt: now,
      updatedAt: now,
    })

    const savedGroups: SavedQuestionGroup[] = []

    for (const [groupIndex, group] of section.questionGroups.entries()) {
      const groupId = crypto.randomUUID()
      await db.insert(practiceQuestionGroup).values({
        id: groupId,
        sectionId,
        order: groupIndex + 1,
        title: group.title,
        instructions: '',
        startQuestionNumber: group.startQuestionNumber,
        endQuestionNumber: group.endQuestionNumber,
        questionType: group.questionType,
        interactionType: group.interactionType,
        createdAt: now,
        updatedAt: now,
      })

      const savedQuestions: SavedQuestion[] = []

      for (const question of group.questions) {
        const questionId = crypto.randomUUID()
        await db.insert(practiceQuestion).values({
          id: questionId,
          groupId,
          order: question.number,
          prompt: '',
          options: null,
          answerKey: { value: question.answer },
          createdAt: now,
          updatedAt: now,
        })
        savedQuestions.push({
          id: questionId,
          number: question.number,
          answer: question.answer,
        })
      }

      savedGroups.push({
        id: groupId,
        title: group.title,
        questionType: group.questionType,
        interactionType: group.interactionType,
        startQuestionNumber: group.startQuestionNumber,
        endQuestionNumber: group.endQuestionNumber,
        questions: savedQuestions,
      })
    }

    savedSections.push({
      id: sectionId,
      title: section.title,
      questionGroups: savedGroups,
    })
  }

  await db
    .update(practice)
    .set({ updatedAt: now })
    .where(eq(practice.id, practiceId))

  await invalidatePracticeCache(practiceId)

  return toReadingImportResponse({
    model: input.model,
    confidence: input.confidence,
    sections: savedSections,
  })
}

async function loadReadingPracticeQuestions(practiceId: string) {
  await assertReadingPractice(practiceId)
  const db = getDb()
  const [latestImport] = await db
    .select()
    .from(practiceAiImport)
    .where(eq(practiceAiImport.practiceId, practiceId))
    .orderBy(desc(practiceAiImport.createdAt))
    .limit(1)

  const sections = await db
    .select()
    .from(practiceSection)
    .where(eq(practiceSection.practiceId, practiceId))
    .orderBy(asc(practiceSection.order))

  const sectionResponses: SavedSection[] = []

  for (const section of sections) {
    const groups = await db
      .select()
      .from(practiceQuestionGroup)
      .where(eq(practiceQuestionGroup.sectionId, section.id))
      .orderBy(asc(practiceQuestionGroup.order))

    const groupResponses: SavedQuestionGroup[] = []

    for (const group of groups) {
      const questions = await db
        .select()
        .from(practiceQuestion)
        .where(eq(practiceQuestion.groupId, group.id))
        .orderBy(asc(practiceQuestion.order))

      groupResponses.push({
        id: group.id,
        title: group.title,
        questionType: group.questionType,
        interactionType: group.interactionType,
        startQuestionNumber: group.startQuestionNumber ?? 0,
        endQuestionNumber: group.endQuestionNumber ?? 0,
        questions: questions.map((question) => ({
          id: question.id,
          number: question.order,
          answer: getAnswerValue(question.answerKey),
        })),
      })
    }

    sectionResponses.push({
      id: section.id,
      title: section.title,
      questionGroups: groupResponses,
    })
  }

  return toReadingImportResponse({
    model: latestImport?.model ?? '',
    confidence: latestImport?.confidence ?? 0,
    sections: sectionResponses,
  })
}

async function loadListeningContent(practiceId: string) {
  await assertListeningPractice(practiceId)
  const db = getDb()
  const [[latestImport], [foundPractice], pdfSource, sections] =
    await Promise.all([
      db
        .select()
        .from(practiceAiImport)
        .where(eq(practiceAiImport.practiceId, practiceId))
        .orderBy(desc(practiceAiImport.createdAt))
        .limit(1),
      db.select().from(practice).where(eq(practice.id, practiceId)).limit(1),
      getLatestPdfAsset(practiceId),
      db
        .select()
        .from(practiceSection)
        .where(eq(practiceSection.practiceId, practiceId))
        .orderBy(asc(practiceSection.order)),
    ])

  const sectionResponses = []
  for (const section of sections) {
    const groups = await db
      .select()
      .from(practiceQuestionGroup)
      .where(eq(practiceQuestionGroup.sectionId, section.id))
      .orderBy(asc(practiceQuestionGroup.order))
    const groupResponses: SavedQuestionGroup[] = []

    for (const group of groups) {
      const questions = await db
        .select()
        .from(practiceQuestion)
        .where(eq(practiceQuestion.groupId, group.id))
        .orderBy(asc(practiceQuestion.order))

      groupResponses.push({
        id: group.id,
        title: group.title,
        questionType: group.questionType,
        interactionType: group.interactionType,
        startQuestionNumber: group.startQuestionNumber ?? 0,
        endQuestionNumber: group.endQuestionNumber ?? 0,
        questions: questions.map((question) => ({
          id: question.id,
          number: question.order,
          answer: getAnswerValue(question.answerKey),
        })),
      })
    }

    sectionResponses.push({
      id: section.id,
      title: section.title,
      questionGroups: groupResponses,
    })
  }

  const audioSection = sections.find(
    (section) =>
      section.audioUrl &&
      section.audioName &&
      section.audioUploadThingKey &&
      section.audioDurationSeconds,
  )
  const transcriptText = formatListeningTranscript(
    sections
      .map((section) => section.transcriptText?.trim() ?? '')
      .filter(Boolean)
      .join('\n\n'),
  )

  return {
    pdfSource: pdfSource?.uploadThingKey
      ? {
          fileName: pdfSource.fileName,
          fileUrl: pdfSource.fileUrl,
          uploadThingKey: pdfSource.uploadThingKey,
        }
      : null,
    audioSource:
      foundPractice?.listeningAudioUrl &&
      foundPractice.listeningAudioName &&
      foundPractice.listeningAudioUploadThingKey &&
      foundPractice.listeningAudioDurationSeconds
        ? {
            fileName: foundPractice.listeningAudioName,
            fileUrl: foundPractice.listeningAudioUrl,
            uploadThingKey: foundPractice.listeningAudioUploadThingKey,
            durationSeconds: foundPractice.listeningAudioDurationSeconds,
          }
        : audioSection
          ? {
              fileName: audioSection.audioName!,
              fileUrl: audioSection.audioUrl!,
              uploadThingKey: audioSection.audioUploadThingKey!,
              durationSeconds: audioSection.audioDurationSeconds!,
            }
          : null,
    transcriptText,
    model: latestImport?.model ?? '',
    confidence: latestImport?.confidence ?? 0,
    sections: sectionResponses,
  }
}

export function getListeningContent(practiceId: string) {
  return readThroughPracticeCache(
    practiceCacheKeys.listeningContent(practiceId),
    () => loadListeningContent(practiceId),
  )
}

export async function saveListeningAudioForPractice({
  practiceId,
  input,
}: {
  practiceId: string
  input: SaveListeningAudioInput
}) {
  await assertListeningPractice(practiceId)
  await assertUploadThingFileUploaded({ ...input.audioSource, kind: 'audio' })

  const db = getDb()
  const [existingPractice] = await db
    .select({
      uploadThingKey: practice.listeningAudioUploadThingKey,
    })
    .from(practice)
    .where(eq(practice.id, practiceId))
    .limit(1)
  const now = new Date()

  try {
    await db.execute(sql`
      WITH updated_practice AS (
        UPDATE practice SET
          listening_audio_uploadthing_key = ${input.audioSource.uploadThingKey},
          listening_audio_url = ${input.audioSource.fileUrl},
          listening_audio_name = ${input.audioSource.fileName},
          listening_audio_duration_seconds = ${input.audioSource.durationSeconds},
          updated_at = ${now}
        WHERE id = ${practiceId}
        RETURNING id
      )
      UPDATE practice_section SET transcript_text = '', updated_at = ${now}
      WHERE practice_id IN (SELECT id FROM updated_practice)
    `)
  } catch (error) {
    if (existingPractice?.uploadThingKey !== input.audioSource.uploadThingKey) {
      await deleteUploadThingFile(input.audioSource.uploadThingKey)
    }
    throw error
  }

  if (
    existingPractice?.uploadThingKey &&
    existingPractice.uploadThingKey !== input.audioSource.uploadThingKey
  ) {
    await deleteUploadThingFile(existingPractice.uploadThingKey)
  }

  await Promise.all([
    invalidatePracticeCache(practiceId),
    invalidateProfilesForPractice(practiceId),
  ])

  return input.audioSource
}

export async function transcribeListeningAudioForPractice({
  practiceId,
  input,
}: {
  practiceId: string
  input: TranscribeListeningAudioInput
}) {
  await assertListeningPractice(practiceId)
  await assertUploadThingFileUploaded({
    ...input.audioSource,
    kind: 'audio',
  })
  const cacheKey = `listening-transcript:v2:${input.audioSource.uploadThingKey}`
  const cachedTranscript = await getCachedValue<string>(cacheKey)

  if (cachedTranscript) return { transcriptText: cachedTranscript }

  const transcriptText = await transcribeListeningPracticeAudio(
    input.audioSource,
  )
  await setCachedValue(cacheKey, transcriptText, 24 * 60 * 60)
  return { transcriptText }
}

export async function formatListeningTranscriptForPractice({
  practiceId,
  input,
}: {
  practiceId: string
  input: FormatListeningTranscriptInput
}) {
  await assertListeningPractice(practiceId)
  const transcriptText = await formatListeningTranscriptWithAi(
    input.transcriptText,
  )
  return { transcriptText }
}

export async function previewListeningPracticePdfForPractice({
  practiceId,
  input,
}: {
  practiceId: string
  input: ImportListeningPracticeInput
}) {
  await assertListeningPractice(practiceId)
  const [, , transcriptText] = await Promise.all([
    assertUploadThingFileUploaded({ ...input.source, kind: 'pdf' }),
    assertUploadThingFileUploaded({ ...input.audioSource, kind: 'audio' }),
    formatListeningTranscriptWithAi(input.transcriptText, {
      fallbackToSource: true,
    }),
  ])
  const imported = await importListeningPracticeFromPdf(
    {
      ...input.source,
      difficulty: 'medium',
      pages: [],
    },
    transcriptText,
  )

  return {
    pdfSource: input.source,
    audioSource: input.audioSource,
    transcriptText,
    model: imported.model,
    confidence: imported.practice.confidence,
    sections: imported.practice.sections.map((section) => ({
      id: crypto.randomUUID(),
      title: section.title,
      questionGroups: section.questionGroups.map((group) => ({
        id: crypto.randomUUID(),
        title: group.title,
        questionType: group.questionType,
        interactionType: group.interactionType,
        startQuestionNumber: group.startQuestionNumber,
        endQuestionNumber: group.endQuestionNumber,
        questions: group.answers.map((answer) => ({
          id: crypto.randomUUID(),
          number: answer.number,
          answer: answer.answer,
        })),
      })),
    })),
  }
}

export async function replaceListeningContent({
  practiceId,
  input,
}: {
  practiceId: string
  input: ListeningContentInput
}) {
  await assertListeningPractice(practiceId)
  await Promise.all([
    input.pdfSource
      ? assertUploadThingFileUploaded({ ...input.pdfSource, kind: 'pdf' })
      : Promise.resolve(),
    input.audioSource
      ? assertUploadThingFileUploaded({ ...input.audioSource, kind: 'audio' })
      : Promise.resolve(),
  ])
  const db = getDb()
  const [existingPdf, existingSections, [existingPractice]] = await Promise.all(
    [
      getLatestPdfAsset(practiceId),
      db
        .select({ uploadThingKey: practiceSection.audioUploadThingKey })
        .from(practiceSection)
        .where(eq(practiceSection.practiceId, practiceId)),
      db
        .select({ uploadThingKey: practice.listeningAudioUploadThingKey })
        .from(practice)
        .where(eq(practice.id, practiceId))
        .limit(1),
    ],
  )
  const now = new Date()
  const sectionRows: Array<{
    id: string
    practiceId: string
    order: number
    title: string
    transcriptText: string
    audioUploadThingKey: string | null
    audioUrl: string | null
    audioName: string | null
    audioDurationSeconds: number | null
    createdAt: string
    updatedAt: string
  }> = []
  const groupRows: Array<{
    id: string
    sectionId: string
    order: number
    title: string
    startQuestionNumber: number
    endQuestionNumber: number
    questionType: string
    interactionType: string
    createdAt: string
    updatedAt: string
  }> = []
  const questionRows: Array<{
    id: string
    groupId: string
    order: number
    answer: string
    createdAt: string
    updatedAt: string
  }> = []

  for (const [sectionIndex, section] of input.sections.entries()) {
    const sectionId = crypto.randomUUID()
    sectionRows.push({
      id: sectionId,
      practiceId,
      order: sectionIndex + 1,
      title: section.title,
      transcriptText: sectionIndex === 0 ? input.transcriptText : '',
      audioUploadThingKey: null,
      audioUrl: null,
      audioName: null,
      audioDurationSeconds: null,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    })

    for (const [groupIndex, group] of section.questionGroups.entries()) {
      const groupId = crypto.randomUUID()
      groupRows.push({
        id: groupId,
        sectionId,
        order: groupIndex + 1,
        title: group.title,
        startQuestionNumber: group.startQuestionNumber,
        endQuestionNumber: group.endQuestionNumber,
        questionType: group.questionType,
        interactionType: group.interactionType,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      })

      for (const question of group.questions) {
        questionRows.push({
          id: crypto.randomUUID(),
          groupId,
          order: question.number,
          answer: question.answer,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        })
      }
    }
  }

  const pdfRows = input.pdfSource
    ? [
        {
          id: crypto.randomUUID(),
          practiceId,
          uploadThingKey: input.pdfSource.uploadThingKey,
          fileUrl: input.pdfSource.fileUrl,
          fileName: input.pdfSource.fileName,
          pageCount: input.pdfSource.pageCount ?? null,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        },
      ]
    : []
  const importRows = input.sections.length
    ? [
        {
          id: crypto.randomUUID(),
          practiceId,
          model: input.model || 'teacher-edited',
          confidence: input.confidence,
          rawOutput: input,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        },
      ]
    : []
  const existingKeys = new Set(
    [
      existingPdf?.uploadThingKey,
      existingPractice?.uploadThingKey,
      ...existingSections.map((section) => section.uploadThingKey),
    ].filter((key): key is string => typeof key === 'string'),
  )
  const retainedKeys = new Set(
    [input.pdfSource?.uploadThingKey, input.audioSource?.uploadThingKey].filter(
      (key): key is string => typeof key === 'string',
    ),
  )

  try {
    await db.execute(sql`
    WITH deleted_pdf AS (
      DELETE FROM practice_pdf_asset WHERE practice_id = ${practiceId}
    ), deleted_import AS (
      DELETE FROM practice_ai_import WHERE practice_id = ${practiceId}
    ), deleted_sections AS (
      DELETE FROM practice_section WHERE practice_id = ${practiceId}
    ), inserted_pdf AS (
      INSERT INTO practice_pdf_asset (
        id, practice_id, uploadthing_key, file_url, file_name, page_count,
        processing_status, created_at, updated_at
      )
      SELECT
        row.id, row."practiceId", row."uploadThingKey", row."fileUrl",
        row."fileName", row."pageCount", 'completed', row."createdAt",
        row."updatedAt"
      FROM jsonb_to_recordset(${JSON.stringify(pdfRows)}::jsonb) AS row(
        id text, "practiceId" text, "uploadThingKey" text, "fileUrl" text,
        "fileName" text, "pageCount" integer, "createdAt" timestamp,
        "updatedAt" timestamp
      )
      RETURNING id
    ), inserted_import AS (
      INSERT INTO practice_ai_import (
        id, practice_id, model, status, confidence, raw_output, created_at,
        updated_at
      )
      SELECT
        row.id, row."practiceId", row.model, 'completed', row.confidence,
        row."rawOutput", row."createdAt", row."updatedAt"
      FROM jsonb_to_recordset(${JSON.stringify(importRows)}::jsonb) AS row(
        id text, "practiceId" text, model text, confidence integer,
        "rawOutput" jsonb, "createdAt" timestamp, "updatedAt" timestamp
      )
      RETURNING id
    ), inserted_sections AS (
      INSERT INTO practice_section (
        id, practice_id, "order", title, instructions, transcript_text,
        audio_uploadthing_key, audio_url, audio_name, audio_duration_seconds,
        created_at, updated_at
      )
      SELECT
        row.id, row."practiceId", row."order", row.title, '',
        row."transcriptText", row."audioUploadThingKey", row."audioUrl",
        row."audioName", row."audioDurationSeconds", row."createdAt",
        row."updatedAt"
      FROM jsonb_to_recordset(${JSON.stringify(sectionRows)}::jsonb) AS row(
        id text, "practiceId" text, "order" integer, title text,
        "transcriptText" text, "audioUploadThingKey" text, "audioUrl" text,
        "audioName" text, "audioDurationSeconds" integer,
        "createdAt" timestamp, "updatedAt" timestamp
      )
      RETURNING id
    ), inserted_groups AS (
      INSERT INTO practice_question_group (
        id, section_id, "order", title, instructions, start_question_number,
        end_question_number, question_type, interaction_type, created_at,
        updated_at
      )
      SELECT
        row.id, row."sectionId", row."order", row.title, '',
        row."startQuestionNumber", row."endQuestionNumber",
        CAST(row."questionType" AS practice_question_type),
        CAST(row."interactionType" AS practice_question_interaction),
        row."createdAt", row."updatedAt"
      FROM jsonb_to_recordset(${JSON.stringify(groupRows)}::jsonb) AS row(
        id text, "sectionId" text, "order" integer, title text,
        "startQuestionNumber" integer, "endQuestionNumber" integer,
        "questionType" text, "interactionType" text, "createdAt" timestamp,
        "updatedAt" timestamp
      )
      INNER JOIN inserted_sections ON inserted_sections.id = row."sectionId"
      RETURNING id
    ), inserted_questions AS (
      INSERT INTO practice_question (
        id, group_id, "order", prompt, answer_key, points, created_at,
        updated_at
      )
      SELECT
        row.id, row."groupId", row."order", '',
        jsonb_build_object('value', row.answer), 1, row."createdAt",
        row."updatedAt"
      FROM jsonb_to_recordset(${JSON.stringify(questionRows)}::jsonb) AS row(
        id text, "groupId" text, "order" integer, answer text,
        "createdAt" timestamp, "updatedAt" timestamp
      )
      INNER JOIN inserted_groups ON inserted_groups.id = row."groupId"
      RETURNING id
    )
    UPDATE practice SET
      listening_audio_uploadthing_key = ${input.audioSource?.uploadThingKey ?? null},
      listening_audio_url = ${input.audioSource?.fileUrl ?? null},
      listening_audio_name = ${input.audioSource?.fileName ?? null},
      listening_audio_duration_seconds = ${input.audioSource?.durationSeconds ?? null},
      updated_at = ${now}
    WHERE id = ${practiceId}
    `)
  } catch (error) {
    const uncommittedKeys = [...retainedKeys].filter(
      (key) => !existingKeys.has(key),
    )
    await Promise.all(uncommittedKeys.map((key) => deleteUploadThingFile(key)))
    throw error
  }

  const removedKeys = [...existingKeys].filter((key) => !retainedKeys.has(key))

  if (removedKeys.length > 0) await deleteUploadThingFiles(removedKeys)
  await Promise.all([
    invalidatePracticeCache(practiceId),
    invalidateProfilesForPractice(practiceId),
  ])
  return getListeningContent(practiceId)
}
