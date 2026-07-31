import type { Hono } from 'hono'

import { env } from '../../lib/env'

import {
  getStudentsPage,
  updateStudentPracticeAccess,
} from './students.service'
import {
  studentParamsSchema,
  studentsQuerySchema,
  updateStudentPracticeAccessSchema,
} from './students.schema'
import { getManagementSession } from './students.auth'

function hasTrustedOrigin(headers: Headers) {
  const origin = headers.get('origin')
  return origin !== null && env.webOrigins.includes(origin)
}

export function registerStudentsRoutes(app: Hono) {
  app.get('/api/students', async (c) => {
    const { session, isAllowed } = await getManagementSession(c.req.raw.headers)

    if (!session) {
      return c.json({ message: 'Authentication required' }, 401)
    }

    if (!isAllowed) {
      return c.json({ message: 'Teacher or admin access required' }, 403)
    }

    const query = studentsQuerySchema.parse(c.req.query())
    const students = await getStudentsPage(query)

    return c.json(students)
  })

  app.patch('/api/students/:studentId/practice-access', async (c) => {
    const { session, isAllowed } = await getManagementSession(c.req.raw.headers)

    if (!session) {
      return c.json({ message: 'Authentication required' }, 401)
    }

    if (!isAllowed) {
      return c.json({ message: 'Teacher or admin access required' }, 403)
    }

    if (!hasTrustedOrigin(c.req.raw.headers)) {
      return c.json({ message: 'Trusted origin required' }, 403)
    }

    const params = studentParamsSchema.safeParse(c.req.param())
    const input = updateStudentPracticeAccessSchema.safeParse(
      await c.req.json().catch(() => null),
    )
    if (!params.success || !input.success) {
      return c.json({ message: 'Invalid student access update' }, 400)
    }

    const updatedStudent = await updateStudentPracticeAccess(
      params.data.studentId,
      input.data,
    )
    if (!updatedStudent) {
      return c.json({ message: 'Student was not found' }, 404)
    }

    return c.json(updatedStudent)
  })
}
