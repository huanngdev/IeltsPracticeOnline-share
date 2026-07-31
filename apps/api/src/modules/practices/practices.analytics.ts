import {
  practice,
  practiceAttempt,
  practiceQuestion,
  practiceQuestionGroup,
  practiceSection,
  user,
} from '@repo/db'
import {
  normalizeAnswerForComparison,
  normalizeMultiAnswerForComparison,
} from '@repo/shared'
import { and, asc, desc, eq, gte } from 'drizzle-orm'

import { getDb } from '../../infra/db'

import { practiceCacheKeys, readThroughPracticeCache } from './practices.cache'
import type {
  PracticeAnalyticsAttemptsQuery,
  PracticeAnalyticsRange,
} from './practices.schema'
import {
  expireOverduePracticeAttempts,
  type PracticeResultSnapshot,
} from './practices.service'
import {
  averageAnalyticsValues as average,
  getAnalyticsBucketKey as getBucketKey,
  getAnalyticsRangeStart as getRangeStart,
  getLatestTerminalAttempts,
  medianAnalyticsValues as median,
  type AnalyticsAttemptRow,
} from './practices.analytics-calculations'

const terminalStatuses = new Set(['submitted', 'expired'])

function isResultSnapshot(value: unknown): value is PracticeResultSnapshot {
  return (
    typeof value === 'object' &&
    value !== null &&
    'version' in value &&
    value.version === 2 &&
    'summary' in value &&
    typeof value.summary === 'object' &&
    value.summary !== null &&
    'percentage' in value.summary &&
    typeof value.summary.percentage === 'number' &&
    'sections' in value &&
    Array.isArray(value.sections)
  )
}

async function assertPracticeExists(practiceId: string) {
  const db = getDb()
  const [foundPractice] = await db
    .select({ id: practice.id })
    .from(practice)
    .where(eq(practice.id, practiceId))
    .limit(1)

  if (!foundPractice) throw new Error('Practice was not found')
}

async function loadAttemptRows(
  practiceId: string,
  range: PracticeAnalyticsRange,
) {
  const db = getDb()
  const rangeStart = getRangeStart(range)
  const conditions = [eq(practiceAttempt.practiceId, practiceId)]
  if (rangeStart) conditions.push(gte(practiceAttempt.startedAt, rangeStart))

  return db
    .select({
      id: practiceAttempt.id,
      userId: practiceAttempt.userId,
      studentName: user.name,
      studentEmail: user.email,
      status: practiceAttempt.status,
      startedAt: practiceAttempt.startedAt,
      submittedAt: practiceAttempt.submittedAt,
      durationSeconds: practiceAttempt.durationSeconds,
      resultSnapshot: practiceAttempt.resultSnapshot,
    })
    .from(practiceAttempt)
    .innerJoin(user, eq(user.id, practiceAttempt.userId))
    .where(and(...conditions))
    .orderBy(desc(practiceAttempt.startedAt))
}

function buildTrend(
  rows: AnalyticsAttemptRow[],
  latestRows: AnalyticsAttemptRow[],
  range: PracticeAnalyticsRange,
) {
  const buckets = new Map<
    string,
    { key: string; attempts: number; accuracyValues: number[] }
  >()

  for (const row of rows) {
    const key = getBucketKey(row.startedAt, range)
    const bucket = buckets.get(key) ?? { key, attempts: 0, accuracyValues: [] }
    bucket.attempts += 1
    buckets.set(key, bucket)
  }

  for (const row of latestRows) {
    if (!isResultSnapshot(row.resultSnapshot)) continue
    const key = getBucketKey(row.startedAt, range)
    const bucket = buckets.get(key) ?? { key, attempts: 0, accuracyValues: [] }
    bucket.accuracyValues.push(row.resultSnapshot.summary.percentage)
    buckets.set(key, bucket)
  }

  return Array.from(buckets.values())
    .sort((left, right) => left.key.localeCompare(right.key))
    .map((bucket) => ({
      bucket: bucket.key,
      attempts: bucket.attempts,
      averageAccuracy: average(bucket.accuracyValues),
    }))
}

function buildAccuracyDistribution(rows: AnalyticsAttemptRow[]) {
  const buckets = Array.from({ length: 10 }, (_, index) => ({
    bucket: index === 9 ? '90–100%' : `${index * 10}–${index * 10 + 9}%`,
    count: 0,
  }))

  for (const row of rows) {
    if (!isResultSnapshot(row.resultSnapshot)) continue
    const index = Math.min(
      9,
      Math.floor(row.resultSnapshot.summary.percentage / 10),
    )
    const bucket = buckets[index]
    if (bucket) bucket.count += 1
  }

  return buckets
}

function buildBandDistribution(rows: AnalyticsAttemptRow[]) {
  const counts = new Map<number, number>()
  for (const row of rows) {
    if (!isResultSnapshot(row.resultSnapshot)) continue
    const band = row.resultSnapshot.summary.estimatedBand
    if (band !== null) counts.set(band, (counts.get(band) ?? 0) + 1)
  }

  return Array.from(counts, ([band, count]) => ({ band, count })).sort(
    (left, right) => left.band - right.band,
  )
}

function getQuestionTypeCategory(questionType: string) {
  if (questionType.startsWith('multiple_choice')) return 'Multiple choice'
  if (questionType.startsWith('matching')) return 'Matching'
  if (questionType.includes('completion') || questionType === 'short_answer') {
    return 'Completion'
  }
  return 'Other'
}

function getWrongAnswerKey(answer: string, questionType: string) {
  if (questionType === 'multiple_choice_multiple') {
    return normalizeMultiAnswerForComparison(answer).join('|')
  }
  return normalizeAnswerForComparison(answer)
}

function buildQuestionAnalytics(
  rows: AnalyticsAttemptRow[],
  currentQuestionIds: Set<string>,
) {
  const questions = new Map<
    string,
    {
      id: string
      number: number
      groupTitle: string
      questionType: string
      prompt: string
      correctAnswer: string
      sampleSize: number
      correct: number
      incorrect: number
      unanswered: number
      wrongAnswers: Map<
        string,
        { count: number; variants: Map<string, number> }
      >
    }
  >()
  const typeStats = new Map<string, { correct: number; total: number }>()

  for (const row of rows) {
    if (!isResultSnapshot(row.resultSnapshot)) continue
    for (const section of row.resultSnapshot.sections) {
      for (const question of section.questions) {
        const category = getQuestionTypeCategory(question.questionType)
        const typeStat = typeStats.get(category) ?? { correct: 0, total: 0 }
        typeStat.total += 1
        typeStat.correct += question.isCorrect ? 1 : 0
        typeStats.set(category, typeStat)

        if (!currentQuestionIds.has(question.id)) continue
        const stat = questions.get(question.id) ?? {
          id: question.id,
          number: question.number,
          groupTitle: question.groupTitle,
          questionType: question.questionType,
          prompt: question.prompt,
          correctAnswer: question.correctAnswer,
          sampleSize: 0,
          correct: 0,
          incorrect: 0,
          unanswered: 0,
          wrongAnswers: new Map(),
        }
        stat.sampleSize += 1
        if (question.isCorrect) {
          stat.correct += 1
        } else if (!question.studentAnswer.trim()) {
          stat.unanswered += 1
        } else {
          stat.incorrect += 1
          const key = getWrongAnswerKey(
            question.studentAnswer,
            question.questionType,
          )
          if (key) {
            const wrong = stat.wrongAnswers.get(key) ?? {
              count: 0,
              variants: new Map<string, number>(),
            }
            wrong.count += 1
            wrong.variants.set(
              question.studentAnswer,
              (wrong.variants.get(question.studentAnswer) ?? 0) + 1,
            )
            stat.wrongAnswers.set(key, wrong)
          }
        }
        questions.set(question.id, stat)
      }
    }
  }

  const mostMissed = Array.from(questions.values())
    .map((stat) => {
      const missed = stat.incorrect + stat.unanswered
      const commonWrongAnswers = Array.from(stat.wrongAnswers.values())
        .map((wrong) => ({
          answer:
            Array.from(wrong.variants.entries()).sort(
              (left, right) => right[1] - left[1],
            )[0]?.[0] ?? '',
          count: wrong.count,
        }))
        .sort((left, right) => right.count - left.count)
        .slice(0, 3)

      return {
        id: stat.id,
        number: stat.number,
        groupTitle: stat.groupTitle,
        questionType: stat.questionType,
        prompt: stat.prompt,
        correctAnswer: stat.correctAnswer,
        sampleSize: stat.sampleSize,
        correct: stat.correct,
        incorrect: stat.incorrect,
        unanswered: stat.unanswered,
        missed,
        missedRate:
          stat.sampleSize === 0
            ? 0
            : Math.round((missed / stat.sampleSize) * 1000) / 10,
        commonWrongAnswers,
      }
    })
    .sort(
      (left, right) =>
        right.missed - left.missed || right.missedRate - left.missedRate,
    )

  const questionTypePerformance = Array.from(
    typeStats,
    ([questionType, stat]) => ({
      questionType,
      sampleSize: stat.total,
      accuracy:
        stat.total === 0
          ? 0
          : Math.round((stat.correct / stat.total) * 1000) / 10,
    }),
  ).sort((left, right) => right.accuracy - left.accuracy)

  return { mostMissed, questionTypePerformance }
}

async function loadCurrentQuestionIds(practiceId: string) {
  const db = getDb()
  const rows = await db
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
    .where(eq(practiceSection.practiceId, practiceId))
    .orderBy(asc(practiceQuestion.order))
  return new Set(rows.map((row) => row.id))
}

export async function getPracticeAnalytics(
  practiceId: string,
  range: PracticeAnalyticsRange,
) {
  await assertPracticeExists(practiceId)
  await expireOverduePracticeAttempts(practiceId)

  return readThroughPracticeCache(
    practiceCacheKeys.analytics(practiceId, range),
    async () => {
      const [rows, currentQuestionIds] = await Promise.all([
        loadAttemptRows(practiceId, range),
        loadCurrentQuestionIds(practiceId),
      ])
      const latestRows = getLatestTerminalAttempts(rows)
      const gradedLatestRows = latestRows.filter((row) =>
        isResultSnapshot(row.resultSnapshot),
      )
      const percentages = gradedLatestRows.map(
        (row) =>
          (row.resultSnapshot as PracticeResultSnapshot).summary.percentage,
      )
      const bands = gradedLatestRows.flatMap((row) => {
        const band = (row.resultSnapshot as PracticeResultSnapshot).summary
          .estimatedBand
        return band === null ? [] : [band]
      })
      const durations = gradedLatestRows.flatMap((row) =>
        row.durationSeconds === null ? [] : [row.durationSeconds],
      )
      const finished = rows.filter((row) =>
        terminalStatuses.has(row.status),
      ).length
      const questionAnalytics = buildQuestionAnalytics(
        gradedLatestRows,
        currentQuestionIds,
      )

      return {
        range,
        generatedAt: Date.now(),
        summary: {
          students: new Set(rows.map((row) => row.userId)).size,
          totalAttempts: rows.length,
          submitted: rows.filter((row) => row.status === 'submitted').length,
          expired: rows.filter((row) => row.status === 'expired').length,
          active: rows.filter((row) => row.status === 'in_progress').length,
          finishedRate:
            rows.length === 0
              ? 0
              : Math.round((finished / rows.length) * 1000) / 10,
          averageAccuracy: average(percentages),
          medianBand: median(bands),
          medianDurationSeconds: median(durations),
          legacyUngradedAttempts: latestRows.length - gradedLatestRows.length,
        },
        trend: buildTrend(rows, gradedLatestRows, range),
        accuracyDistribution: buildAccuracyDistribution(gradedLatestRows),
        bandDistribution: buildBandDistribution(gradedLatestRows),
        questionTypePerformance: questionAnalytics.questionTypePerformance,
        mostMissedQuestions: questionAnalytics.mostMissed,
      }
    },
  )
}

function toAttemptListItem(row: AnalyticsAttemptRow) {
  if (!isResultSnapshot(row.resultSnapshot)) return null
  return {
    id: row.id,
    student: { id: row.userId, name: row.studentName, email: row.studentEmail },
    status: row.status as 'submitted' | 'expired',
    score: row.resultSnapshot.summary.rawScore,
    maxScore: row.resultSnapshot.summary.maxScore,
    accuracy: row.resultSnapshot.summary.percentage,
    estimatedBand: row.resultSnapshot.summary.estimatedBand,
    durationSeconds:
      row.durationSeconds ?? row.resultSnapshot.attempt.durationSeconds,
    submittedAt:
      row.submittedAt?.getTime() ?? row.resultSnapshot.attempt.submittedAt,
  }
}

export async function listPracticeAnalyticsAttempts(
  practiceId: string,
  query: PracticeAnalyticsAttemptsQuery,
) {
  await assertPracticeExists(practiceId)
  await expireOverduePracticeAttempts(practiceId)
  const latestRows = getLatestTerminalAttempts(
    await loadAttemptRows(practiceId, query.range),
  )
  const normalizedQuery = query.q.toLocaleLowerCase('en')
  const filtered = latestRows
    .filter(
      (row) =>
        !normalizedQuery ||
        row.studentName.toLocaleLowerCase('en').includes(normalizedQuery) ||
        row.studentEmail.toLocaleLowerCase('en').includes(normalizedQuery),
    )
    .flatMap((row) => {
      const item = toAttemptListItem(row)
      return item ? [item] : []
    })
  const total = filtered.length
  const totalPages = Math.max(1, Math.ceil(total / query.pageSize))
  const page = Math.min(query.page, totalPages)
  const offset = (page - 1) * query.pageSize

  return {
    data: filtered.slice(offset, offset + query.pageSize),
    pagination: {
      page,
      pageSize: query.pageSize,
      total,
      totalPages,
      hasPreviousPage: page > 1,
      hasNextPage: page < totalPages,
    },
  }
}

export async function getPracticeAnalyticsAttempt(
  practiceId: string,
  attemptId: string,
) {
  await assertPracticeExists(practiceId)
  await expireOverduePracticeAttempts(practiceId)
  const db = getDb()
  const [row] = await db
    .select({
      id: practiceAttempt.id,
      userId: practiceAttempt.userId,
      studentName: user.name,
      studentEmail: user.email,
      status: practiceAttempt.status,
      startedAt: practiceAttempt.startedAt,
      submittedAt: practiceAttempt.submittedAt,
      durationSeconds: practiceAttempt.durationSeconds,
      resultSnapshot: practiceAttempt.resultSnapshot,
    })
    .from(practiceAttempt)
    .innerJoin(user, eq(user.id, practiceAttempt.userId))
    .where(
      and(
        eq(practiceAttempt.id, attemptId),
        eq(practiceAttempt.practiceId, practiceId),
      ),
    )
    .limit(1)

  if (!row) throw new Error('Practice attempt was not found')
  if (row.status === 'in_progress')
    throw new Error('Practice attempt is still active')
  if (!isResultSnapshot(row.resultSnapshot)) {
    throw new Error('Practice result is unavailable')
  }

  return {
    student: { id: row.userId, name: row.studentName, email: row.studentEmail },
    result: row.resultSnapshot,
  }
}
