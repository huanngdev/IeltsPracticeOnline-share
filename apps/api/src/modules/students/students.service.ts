import { and, asc, count, eq, ilike, or } from 'drizzle-orm'

import { user } from '@repo/db'

import { getDb } from '../../infra/db'

import type { StudentsQuery } from './students.schema'
import type { UpdateStudentPracticeAccessInput } from './students.schema'

export async function getStudentsPage(query: StudentsQuery) {
  const db = getDb()
  const offset = (query.page - 1) * query.pageSize
  const searchFilter = query.q
    ? or(ilike(user.name, `%${query.q}%`), ilike(user.email, `%${query.q}%`))
    : undefined
  const where = and(eq(user.role, 'student'), searchFilter)

  const [students, totalResult] = await Promise.all([
    db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        emailVerified: user.emailVerified,
        image: user.image,
        role: user.role,
        canAccessPractices: user.canAccessPractices,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      })
      .from(user)
      .where(where)
      .orderBy(asc(user.name), asc(user.email))
      .limit(query.pageSize)
      .offset(offset),
    db.select({ total: count() }).from(user).where(where),
  ])

  const total = totalResult[0]?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / query.pageSize))

  return {
    data: students.map((student) => ({
      ...student,
      createdAt: student.createdAt.getTime(),
      updatedAt: student.updatedAt.getTime(),
    })),
    pagination: {
      page: query.page,
      pageSize: query.pageSize,
      total,
      totalPages,
      hasPreviousPage: query.page > 1,
      hasNextPage: query.page < totalPages,
    },
  }
}

export async function updateStudentPracticeAccess(
  studentId: string,
  input: UpdateStudentPracticeAccessInput,
) {
  const [updatedStudent] = await getDb()
    .update(user)
    .set({
      canAccessPractices: input.canAccessPractices,
      updatedAt: new Date(),
    })
    .where(and(eq(user.id, studentId), eq(user.role, 'student')))
    .returning({
      id: user.id,
      canAccessPractices: user.canAccessPractices,
      updatedAt: user.updatedAt,
    })

  return updatedStudent
    ? { ...updatedStudent, updatedAt: updatedStudent.updatedAt.getTime() }
    : null
}
