import type { Hono } from 'hono'

import { user } from '@repo/db'
import { sharedVersion } from '@repo/shared'

import { getDb } from '../../infra/db'

export function registerHealthRoutes(app: Hono) {
  app.get('/', (c) => {
    return c.text(`Hello Hono! shared@${sharedVersion}`)
  })

  app.get('/health/db', async (c) => {
    const db = getDb()
    const result = await db.select().from(user).limit(1)
    return c.json({ ok: true, users: result })
  })
}
