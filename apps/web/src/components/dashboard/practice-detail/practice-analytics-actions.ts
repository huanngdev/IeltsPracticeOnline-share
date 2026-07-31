import { z } from 'zod'

import { api } from '@/lib/http'

export const analyticsRangeSchema = z.enum(['all', '7d', '30d', '90d'])
export type AnalyticsRange = z.infer<typeof analyticsRangeSchema>

const resultQuestionSchema = z.object({
  id: z.string(),
  number: z.number(),
  prompt: z.string(),
  groupTitle: z.string(),
  questionType: z.string(),
  studentAnswer: z.string(),
  correctAnswer: z.string(),
  isCorrect: z.boolean(),
  pointsAwarded: z.number(),
  pointsPossible: z.number(),
  explanation: z.string().nullable(),
  evidenceQuote: z.string().nullable(),
})

const resultSnapshotSchema = z.object({
  version: z.literal(2),
  practice: z.object({
    id: z.string(),
    title: z.string(),
    skill: z.enum(['reading', 'listening']),
    readingModule: z.enum(['academic', 'general_training']),
  }),
  attempt: z.object({
    id: z.string(),
    status: z.enum(['submitted', 'expired']),
    startedAt: z.number().int().nonnegative(),
    expiresAt: z.number().int().nonnegative().nullable(),
    submittedAt: z.number().int().nonnegative(),
    durationSeconds: z.number(),
  }),
  summary: z.object({
    correctAnswers: z.number(),
    totalQuestions: z.number(),
    rawScore: z.number(),
    maxScore: z.number(),
    percentage: z.number(),
    estimatedBand: z.number().nullable(),
    bandEligible: z.boolean(),
  }),
  sections: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      questions: z.array(resultQuestionSchema),
    }),
  ),
})

const analyticsSchema = z.object({
  range: analyticsRangeSchema,
  generatedAt: z.number().int().nonnegative(),
  summary: z.object({
    students: z.number(),
    totalAttempts: z.number(),
    submitted: z.number(),
    expired: z.number(),
    active: z.number(),
    finishedRate: z.number(),
    averageAccuracy: z.number().nullable(),
    medianBand: z.number().nullable(),
    medianDurationSeconds: z.number().nullable(),
    legacyUngradedAttempts: z.number(),
  }),
  trend: z.array(
    z.object({
      bucket: z.string(),
      attempts: z.number(),
      averageAccuracy: z.number().nullable(),
    }),
  ),
  accuracyDistribution: z.array(
    z.object({ bucket: z.string(), count: z.number() }),
  ),
  bandDistribution: z.array(z.object({ band: z.number(), count: z.number() })),
  questionTypePerformance: z.array(
    z.object({
      questionType: z.string(),
      sampleSize: z.number(),
      accuracy: z.number(),
    }),
  ),
  mostMissedQuestions: z.array(
    z.object({
      id: z.string(),
      number: z.number(),
      groupTitle: z.string(),
      questionType: z.string(),
      prompt: z.string(),
      correctAnswer: z.string(),
      sampleSize: z.number(),
      correct: z.number(),
      incorrect: z.number(),
      unanswered: z.number(),
      missed: z.number(),
      missedRate: z.number(),
      commonWrongAnswers: z.array(
        z.object({ answer: z.string(), count: z.number() }),
      ),
    }),
  ),
})

const studentSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
})
const attemptListItemSchema = z.object({
  id: z.string(),
  student: studentSchema,
  status: z.enum(['submitted', 'expired']),
  score: z.number(),
  maxScore: z.number(),
  accuracy: z.number(),
  estimatedBand: z.number().nullable(),
  durationSeconds: z.number(),
  submittedAt: z.number().int().nonnegative(),
})
const attemptsResponseSchema = z.object({
  data: z.array(attemptListItemSchema),
  pagination: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
    hasPreviousPage: z.boolean(),
    hasNextPage: z.boolean(),
  }),
})
const attemptDetailSchema = z.object({
  student: studentSchema,
  result: resultSnapshotSchema,
})

export type PracticeAnalytics = z.infer<typeof analyticsSchema>
export type PracticeAnalyticsAttempt = z.infer<typeof attemptListItemSchema>
export type PracticeAnalyticsAttemptDetail = z.infer<typeof attemptDetailSchema>

export async function getPracticeAnalytics(
  practiceId: string,
  range: AnalyticsRange,
) {
  const response = await api.get(`/api/practices/${practiceId}/analytics`, {
    params: { range },
  })
  return analyticsSchema.parse(response.data)
}

export async function getPracticeAnalyticsAttempts(
  practiceId: string,
  query: { page: number; pageSize: number; q: string; range: AnalyticsRange },
) {
  const response = await api.get(
    `/api/practices/${practiceId}/analytics/attempts`,
    { params: query },
  )
  return attemptsResponseSchema.parse(response.data)
}

export async function getPracticeAnalyticsAttempt(
  practiceId: string,
  attemptId: string,
) {
  const response = await api.get(
    `/api/practices/${practiceId}/analytics/attempts/${attemptId}`,
  )
  return attemptDetailSchema.parse(response.data)
}
