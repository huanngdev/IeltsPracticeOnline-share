import { and, eq } from 'drizzle-orm'

import { user } from '@repo/db'

import { getDb } from '../db'
import { auth } from '../../lib/auth'

import { canAccessStudentPractices, hasTeacherAccess } from './access-policy'

export { teacherAccessRoles, type TeacherAccessRole } from './access-policy'

export async function getSessionWithRole(headers: Headers) {
  const session = await auth.api.getSession({
    headers,
  })

  const role = session
    ? (session.user as typeof session.user & { role?: string }).role
    : null

  return {
    session,
    role,
  }
}

export async function getTeacherAccessSession(headers: Headers) {
  const { session, role } = await getSessionWithRole(headers)

  return {
    session,
    role,
    isAllowed: hasTeacherAccess(role),
  }
}

export async function getStudentPracticeAccessSession(headers: Headers) {
  const { session, role } = await getSessionWithRole(headers)

  if (!session) {
    return { session, role, isAllowed: false }
  }

  if (role !== 'student') {
    return {
      session,
      role,
      isAllowed: canAccessStudentPractices(role, false),
    }
  }

  const [student] = await getDb()
    .select({ canAccessPractices: user.canAccessPractices })
    .from(user)
    .where(and(eq(user.id, session.user.id), eq(user.role, 'student')))
    .limit(1)

  return {
    session,
    role,
    isAllowed: canAccessStudentPractices(
      role,
      student?.canAccessPractices ?? false,
    ),
  }
}
