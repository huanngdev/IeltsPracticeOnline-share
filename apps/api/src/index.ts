import { createApp } from './infra/http'
import { uploadThingHandler } from './infra/uploadthing'
import { env } from './lib/env'
import { logger } from './lib/logger'
import { requestLogger } from './middleware/request-logger'
import { registerAuthRoutes } from './modules/auth/auth.routes'
import { registerHealthRoutes } from './modules/health/health.routes'
import { registerPracticesRoutes } from './modules/practices/practices.routes'
import { registerStudentsRoutes } from './modules/students/students.routes'
import { registerProfileRoutes } from './modules/profiles/profiles.routes'

const port = env.port
const app = createApp()

app.use(requestLogger)
app.all('/api/uploadthing', (c) => uploadThingHandler(c.req.raw))
registerAuthRoutes(app)
registerHealthRoutes(app)
registerPracticesRoutes(app)
registerStudentsRoutes(app)
registerProfileRoutes(app)

logger.banner('IeltsPracticeOnline API')
logger.success(`Hono app is running at http://localhost:${port}`)
logger.info(`Environment: ${env.nodeEnv}`)
logger.info('Press Ctrl+C to stop the server')

export default {
  port,
  fetch: app.fetch,
}
