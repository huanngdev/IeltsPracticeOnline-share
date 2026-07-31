import { z } from 'zod'

import { api } from '@/lib/http'

const managedStudentSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  emailVerified: z.boolean(),
  image: z.string().nullable(),
  role: z.enum(['student', 'teacher', 'admin']),
  canAccessPractices: z.boolean(),
  createdAt: z.number().int().nonnegative(),
  updatedAt: z.number().int().nonnegative(),
})

const studentsResponseSchema = z.object({
  data: z.array(managedStudentSchema),
  pagination: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
    hasPreviousPage: z.boolean(),
    hasNextPage: z.boolean(),
  }),
})

export type StudentsResponse = z.infer<typeof studentsResponseSchema>

const studentPracticeAccessUpdateSchema = z.object({
  id: z.string(),
  canAccessPractices: z.boolean(),
  updatedAt: z.number().int().nonnegative(),
})

export async function getManagedStudents({
  page,
  pageSize,
  q,
}: {
  page: number
  pageSize: number
  q: string
}) {
  const response = await api.get('/api/students', {
    params: {
      page,
      pageSize,
      q: q || undefined,
    },
  })

  return studentsResponseSchema.parse(response.data)
}

export async function setStudentPracticeAccess({
  studentId,
  canAccessPractices,
}: {
  studentId: string
  canAccessPractices: boolean
}) {
  const response = await api.patch(
    `/api/students/${encodeURIComponent(studentId)}/practice-access`,
    { canAccessPractices },
  )

  return studentPracticeAccessUpdateSchema.parse(response.data)
}
