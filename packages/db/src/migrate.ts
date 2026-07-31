import { migrate } from 'drizzle-orm/neon-http/migrator'

import { createDb } from './client'

const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  throw new Error('DATABASE_URL is not set')
}

await migrate(createDb(databaseUrl), { migrationsFolder: './migrations' })

console.info('Database migrations applied')
