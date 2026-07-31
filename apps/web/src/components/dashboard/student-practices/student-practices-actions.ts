import { z } from 'zod'

import { env } from '@/lib/env'
import { api } from '@/lib/http'
import type { StudentPracticesSearch } from '@/routes/search-params'

import type {
  StudentPractice,
  StudentPracticeAnswer,
  StudentPracticeAttempt,
  StudentPracticeResult,
  StudentPracticeWorkspace,
} from './types'

const studentPracticeSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  skill: z.enum(['reading', 'listening']),
  readingModule: z.enum(['academic', 'general_training']),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  isFree: z.boolean(),
  priceVnd: z.number().int().min(0),
  timerSeconds: z.number().int().nullable(),
  questions: z.number().int(),
  sections: z.number().int(),
  attemptStatus: z.enum(['not_started', 'in_progress', 'completed']),
  latestAttemptId: z.string().uuid().nullable(),
  rawScore: z.number().int().nullable(),
  bandScore: z.string().nullable(),
  lastAttemptAt: z.number().int().nonnegative().nullable(),
})

const studentPracticesResponseSchema = z.object({
  data: z.array(studentPracticeSchema),
  pagination: z.object({
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
    totalPages: z.number().int(),
    hasPreviousPage: z.boolean(),
    hasNextPage: z.boolean(),
  }),
})

const practiceAccessSchema = z.object({
  allowed: z.boolean(),
})

const studentPracticeWorkspaceBaseSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  readingModule: z.enum(['academic', 'general_training']),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  timerSeconds: z.number().int().nullable(),
  pdfSource: z.object({
    fileName: z.string(),
    fileUrl: z.string().url(),
  }),
})

const studentPracticeSectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  questionGroups: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      questionType: z.string(),
      interactionType: z.string(),
      startQuestionNumber: z.number().int().positive(),
      endQuestionNumber: z.number().int().positive(),
      questions: z.array(
        z.object({
          id: z.string(),
          number: z.number().int().positive(),
        }),
      ),
    }),
  ),
})

const studentPracticeAudioSourceSchema = z.object({
  fileName: z.string(),
  fileUrl: z.string().url(),
  durationSeconds: z.number().int().positive(),
})

const studentPracticeWorkspaceSchema = z.discriminatedUnion('skill', [
  studentPracticeWorkspaceBaseSchema.extend({
    skill: z.literal('reading'),
    sections: z.array(studentPracticeSectionSchema),
  }),
  studentPracticeWorkspaceBaseSchema.extend({
    skill: z.literal('listening'),
    audioSource: studentPracticeAudioSourceSchema,
    sections: z.array(studentPracticeSectionSchema),
  }),
])

const studentPracticeAttemptSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['in_progress', 'submitted', 'expired']),
  startedAt: z.number().int().nonnegative(),
  expiresAt: z.number().int().nonnegative().nullable(),
  submittedAt: z.number().int().nonnegative().nullable(),
  serverTime: z.number().int().nonnegative(),
  answers: z.record(z.string(), z.string()),
})

const studentPracticeResultSchema = z.object({
  version: z.literal(2),
  practice: z.object({
    id: z.string().uuid(),
    title: z.string(),
    skill: z.enum(['reading', 'listening']),
    readingModule: z.enum(['academic', 'general_training']),
  }),
  attempt: z.object({
    id: z.string().uuid(),
    status: z.enum(['submitted', 'expired']),
    startedAt: z.number().int().nonnegative(),
    expiresAt: z.number().int().nonnegative().nullable(),
    submittedAt: z.number().int().nonnegative(),
    durationSeconds: z.number().int().min(0),
  }),
  summary: z.object({
    correctAnswers: z.number().int().min(0),
    totalQuestions: z.number().int().min(0),
    rawScore: z.number().int().min(0),
    maxScore: z.number().int().min(0),
    percentage: z.number().min(0).max(100),
    estimatedBand: z.number().min(0).max(9).nullable(),
    bandEligible: z.boolean(),
  }),
  pdfSource: z
    .object({
      fileName: z.string(),
      fileUrl: z.string().url(),
    })
    .nullable(),
  listeningReview: z
    .object({
      transcriptText: z.string(),
      audioSource: studentPracticeAudioSourceSchema.nullable(),
    })
    .optional(),
  sections: z.array(
    z.object({
      id: z.string().uuid(),
      title: z.string(),
      questions: z.array(
        z.object({
          id: z.string().uuid(),
          number: z.number().int().positive(),
          prompt: z.string(),
          groupTitle: z.string(),
          questionType: z.string(),
          studentAnswer: z.string(),
          correctAnswer: z.string(),
          isCorrect: z.boolean(),
          pointsAwarded: z.number().int().min(0),
          pointsPossible: z.number().int().min(0),
          explanation: z.string().nullable(),
          evidenceQuote: z.string().nullable(),
        }),
      ),
    }),
  ),
})

export async function getStudentPractices(query: StudentPracticesSearch) {
  const response = await api.get('/api/student/practices', { params: query })
  return studentPracticesResponseSchema.parse(response.data) as {
    data: StudentPractice[]
    pagination: z.infer<typeof studentPracticesResponseSchema>['pagination']
  }
}

export async function getPracticeAccess() {
  const response = await api.get('/api/student/practice-access')
  return practiceAccessSchema.parse(response.data)
}

export async function getStudentPracticeWorkspace(practiceId: string) {
  const response = await api.get(`/api/student/practices/${practiceId}`)
  return studentPracticeWorkspaceSchema.parse(
    response.data,
  ) as StudentPracticeWorkspace
}

export async function startStudentPracticeAttempt(practiceId: string) {
  const response = await api.post(
    `/api/student/practices/${practiceId}/attempts/start`,
  )
  return studentPracticeAttemptSchema.parse(
    response.data,
  ) as StudentPracticeAttempt
}

export async function saveStudentPracticeAnswers(
  attemptId: string,
  answers: StudentPracticeAnswer[],
) {
  await api.patch(`/api/student/practice-attempts/${attemptId}/answers`, {
    answers,
  })
}

export async function submitStudentPracticeAttempt(
  attemptId: string,
  answers: StudentPracticeAnswer[],
) {
  const response = await api.post(
    `/api/student/practice-attempts/${attemptId}/submit`,
    { answers },
  )
  return studentPracticeAttemptSchema.parse(
    response.data,
  ) as StudentPracticeAttempt
}

export async function getStudentPracticeResult(attemptId: string) {
  const response = await api.get(
    `/api/student/practice-attempts/${attemptId}/result`,
  )
  return studentPracticeResultSchema.parse(
    response.data,
  ) as StudentPracticeResult
}

export function submitStudentPracticeAttemptOnPageHide(
  attemptId: string,
  answers: StudentPracticeAnswer[],
) {
  const url = new URL(
    `/api/student/practice-attempts/${attemptId}/submit`,
    env.apiUrl,
  )
  const body = new Blob([JSON.stringify({ answers })], {
    type: 'text/plain;charset=UTF-8',
  })

  return navigator.sendBeacon(url, body)
}
