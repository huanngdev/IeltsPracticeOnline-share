import { createDb } from '@repo/db'

import { env } from '../lib/env'

export function getDb() {
  return createDb(env.databaseUrl)
}
