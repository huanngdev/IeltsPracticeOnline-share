import { z } from 'zod'

import { api } from '@/lib/http'

import type { ManagedPractice } from './types'

const managedPracticeSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  skill: z.enum(['reading', 'listening']),
  readingModule: z.enum(['academic', 'general_training']),
  status: z.enum(['draft', 'published', 'archived']).catch('draft'),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  isFree: z.boolean(),
  priceVnd: z.number().int().min(0),
  timerSeconds: z.number().int().nullable(),
  publishedAt: z.number().int().nonnegative().nullable(),
  questions: z.number().int().catch(0),
  sections: z.number().int().catch(0),
  attempts: z.number().int().catch(0),
  updatedAt: z.number().int().nonnegative(),
  reviewCompleteness: z.number().int().catch(0),
  missingItems: z.array(z.string()).catch([]),
})

type CreatePracticePayload = {
  title: string
  description: string
  skill: 'reading' | 'listening'
  difficulty: 'easy' | 'medium' | 'hard'
}

export type UpdatePracticeSettingsPayload = Pick<
  ManagedPractice,
  | 'title'
  | 'description'
  | 'difficulty'
  | 'readingModule'
  | 'isFree'
  | 'priceVnd'
  | 'timerSeconds'
  | 'status'
>

export type PracticesQuery = {
  page: number
  pageSize: number
  q: string
  skill: 'all' | 'reading' | 'listening'
  status: 'all' | 'draft' | 'published' | 'archived' | 'needs_review'
  difficulty: 'all' | 'easy' | 'medium' | 'hard'
}

const practicesResponseSchema = z.object({
  data: z.array(managedPracticeSchema),
  pagination: z.object({
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
    totalPages: z.number().int(),
    hasPreviousPage: z.boolean(),
    hasNextPage: z.boolean(),
  }),
})

export type PracticesResponse = {
  data: ManagedPractice[]
  pagination: z.infer<typeof practicesResponseSchema>['pagination']
}

export type ReadingPdfPagePayload = {
  pageNumber: number
  extractedText?: string
  previewImageUrl?: string
  width?: number
  height?: number
}

export type CreateReadingPracticeFromPdfPayload = {
  fileUrl: string
  fileName: string
  uploadThingKey?: string
  pageCount?: number
  difficulty?: 'easy' | 'medium' | 'hard'
  pages?: ReadingPdfPagePayload[]
}

export async function createPractice(
  payload: CreatePracticePayload,
): Promise<ManagedPractice> {
  const response = await api.post('/api/practices', payload)
  return managedPracticeSchema.parse(response.data)
}

export async function getPractices(
  query: PracticesQuery,
): Promise<PracticesResponse> {
  const response = await api.get('/api/practices', { params: query })
  return practicesResponseSchema.parse(response.data)
}

export async function getPractice(
  practiceId: string,
): Promise<ManagedPractice> {
  const response = await api.get(`/api/practices/${practiceId}`)
  return managedPracticeSchema.parse(response.data)
}

export async function updatePracticeSettings({
  practiceId,
  settings,
}: {
  practiceId: string
  settings: UpdatePracticeSettingsPayload
}): Promise<ManagedPractice> {
  const response = await api.patch(
    `/api/practices/${practiceId}/settings`,
    settings,
  )
  return managedPracticeSchema.parse(response.data)
}

export async function createReadingPracticeFromPdf(
  payload: CreateReadingPracticeFromPdfPayload,
): Promise<ManagedPractice> {
  const response = await api.post(
    '/api/practices/reading/pdf-import',
    payload,
    {
      timeout: 120_000,
    },
  )
  return managedPracticeSchema.parse(response.data)
}
