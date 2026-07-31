import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { secureHeaders } from 'hono/secure-headers'

import { env } from '../lib/env'

export function createApp() {
  const app = new Hono()

  app.use('*', secureHeaders())

  app.use(
    '*',
    cors({
      origin: (origin) => {
        if (env.webOrigins.includes(origin)) {
          return origin
        }

        return null
      },
      credentials: true,
      allowHeaders: [
        'Content-Type',
        'Authorization',
        'b3',
        'traceparent',
        'x-uploadthing-package',
        'x-uploadthing-version',
      ],
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      maxAge: 600,
    }),
  )

  app.use('/api/*', async (c, next) => {
    await next()
    c.header('Cache-Control', 'no-store')
  })

  return app
}
