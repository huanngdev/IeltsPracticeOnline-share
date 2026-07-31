import type { Hono } from 'hono'

import {
  getSessionWithRole,
  getTeacherAccessSession,
} from '../../infra/auth/role-access'

import { getProfile, updateCurrentProfile } from './profiles.service'
import {
  studentProfileParamsSchema,
  updateProfileSchema,
} from './profiles.schema'

export function registerProfileRoutes(app: Hono) {
  app.get('/api/profile', async (c) => {
    const { session } = await getSessionWithRole(c.req.raw.headers)
    if (!session) return c.json({ message: 'Authentication required' }, 401)
    return c.json(await getProfile(session.user.id))
  })

  app.patch('/api/profile', async (c) => {
    const { session } = await getSessionWithRole(c.req.raw.headers)
    if (!session) return c.json({ message: 'Authentication required' }, 401)
    const parsed = updateProfileSchema.safeParse(await c.req.json())
    if (!parsed.success) {
      return c.json(
        { message: 'Invalid profile update', issues: parsed.error.issues },
        400,
      )
    }
    const result = await updateCurrentProfile(
      c.req.raw.headers,
      session.user.id,
      parsed.data,
    )
    for (const [name, value] of result.headers) {
      if (name === 'set-cookie') c.header('Set-Cookie', value, { append: true })
    }
    return c.json(result.profile)
  })

  app.get('/api/students/:studentId/profile', async (c) => {
    const { session, isAllowed } = await getTeacherAccessSession(
      c.req.raw.headers,
    )
    if (!session) return c.json({ message: 'Authentication required' }, 401)
    if (!isAllowed)
      return c.json({ message: 'Teacher or admin access required' }, 403)
    const parsed = studentProfileParamsSchema.safeParse(c.req.param())
    if (!parsed.success)
      return c.json({ message: 'Student profile was not found' }, 404)
    try {
      return c.json(await getProfile(parsed.data.studentId, true))
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === 'Student profile was not found'
      ) {
        return c.json({ message: error.message }, 404)
      }
      throw error
    }
  })
}
