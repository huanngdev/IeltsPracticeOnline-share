import { z } from 'zod'

export const studentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce.number().int().min(5).max(50).catch(10),
  q: z.string().trim().max(100).catch(''),
})

export const studentParamsSchema = z.object({
  studentId: z.string().trim().min(1).max(255),
})

export const updateStudentPracticeAccessSchema = z.object({
  canAccessPractices: z.boolean(),
})

export type StudentsQuery = z.infer<typeof studentsQuerySchema>
export type UpdateStudentPracticeAccessInput = z.infer<
  typeof updateStudentPracticeAccessSchema
>
