import type { Hono } from 'hono'
import { getConnInfo } from 'hono/bun'

import { auth } from '../../lib/auth'
import { env } from '../../lib/env'

export function registerAuthRoutes(app: Hono) {
  app.on(['POST', 'GET'], '/api/auth/*', (c) => {
    if (env.betterAuthTrustedProxies.length) {
      return auth.handler(c.req.raw)
    }

    const clientIp = getConnInfo(c).remote.address
    if (!clientIp) return auth.handler(c.req.raw)

    const headers = new Headers(c.req.raw.headers)
    headers.set('x-runtime-client-ip', clientIp)

    return auth.handler(new Request(c.req.raw, { headers }))
  })
}
