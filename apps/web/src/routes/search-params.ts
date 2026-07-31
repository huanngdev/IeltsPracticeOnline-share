import { z } from 'zod'

export const manageStudentsSearchSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce.number().int().min(5).max(50).catch(10),
  q: z.string().catch(''),
})

export const managePracticesSearchSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce.number().int().min(6).max(48).catch(6),
  q: z.string().catch(''),
  skill: z.enum(['all', 'reading', 'listening']).catch('all'),
  status: z
    .enum(['all', 'draft', 'published', 'archived', 'needs_review'])
    .catch('all'),
  difficulty: z.enum(['all', 'easy', 'medium', 'hard']).catch('all'),
})

export const studentPracticesSearchSchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce.number().int().min(6).max(48).catch(6),
  q: z.string().catch(''),
  skill: z.enum(['all', 'reading', 'listening']).catch('all'),
  attemptStatus: z
    .enum(['all', 'not_started', 'in_progress', 'completed'])
    .catch('all'),
  difficulty: z.enum(['all', 'easy', 'medium', 'hard']).catch('all'),
})

export const practiceDetailSearchSchema = z.object({
  tab: z.enum(['questions', 'settings', 'analytics']).catch('questions'),
  range: z.enum(['all', '7d', '30d', '90d']).catch('all'),
  q: z.string().max(100).catch(''),
  page: z.coerce.number().int().min(1).catch(1),
  attemptId: z.string().trim().min(1).max(128).nullable().catch(null),
})

export type ManageStudentsSearch = z.infer<typeof manageStudentsSearchSchema>
export type ManagePracticesSearch = z.infer<typeof managePracticesSearchSchema>
export type StudentPracticesSearch = z.infer<
  typeof studentPracticesSearchSchema
>
export type PracticeDetailSearch = z.infer<typeof practiceDetailSearchSchema>
