import type { MiddlewareHandler } from 'hono'

import { logger } from '../lib/logger'

export const requestLogger: MiddlewareHandler = async (c, next) => {
  const startedAt = performance.now()

  await next()

  logger.request(
    c.req.method,
    c.req.path,
    c.res.status,
    performance.now() - startedAt,
  )
}
