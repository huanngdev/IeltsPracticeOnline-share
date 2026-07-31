import type { Hono } from 'hono'
import { z } from 'zod'

import {
  getStudentPracticeAccessSession,
  getTeacherAccessSession,
} from '../../infra/auth/role-access'
import { limitAiGeneration } from '../../infra/redis'
import { UploadThingFileNotReadyError } from '../../infra/uploadthing'
import { env } from '../../lib/env'

import {
  createPracticeSchema,
  createReadingPracticeFromPdfSchema,
  formatListeningTranscriptSchema,
  importListeningPracticeSchema,
  importUploadedReadingPdfSchema,
  listeningContentSchema,
  saveListeningAudioSchema,
  practiceAnalyticsAttemptsQuerySchema,
  practiceAnalyticsQuerySchema,
  practicesQuerySchema,
  readingQuestionsDraftSchema,
  saveStudentAttemptAnswersSchema,
  studentPracticesQuerySchema,
  submitStudentAttemptSchema,
  transcribeListeningAudioSchema,
  updatePracticeSettingsSchema,
} from './practices.schema'
import {
  getPracticeAnalytics,
  getPracticeAnalyticsAttempt,
  listPracticeAnalyticsAttempts,
} from './practices.analytics'
import {
  createPracticeDraft,
  deleteReadingPdfSource,
  createReadingPracticeDraftFromPdf,
  getPracticeDetail,
  getStudentPracticeResult,
  getStudentPracticeWorkspace,
  getReadingPdfSource,
  getReadingPracticeQuestions,
  getListeningContent,
  formatListeningTranscriptForPractice,
  listPractices,
  listStudentPractices,
  previewUploadedReadingPdfForPractice,
  previewListeningPracticePdfForPractice,
  replaceReadingPracticeQuestions,
  replaceReadingPdfSource,
  replaceListeningContent,
  saveListeningAudioForPractice,
  saveStudentPracticeAnswers,
  startStudentPracticeAttempt,
  submitStudentPracticeAttempt,
  transcribeListeningAudioForPractice,
  updatePracticeSettings,
} from './practices.service'

function isMissingOpenRouterKeyError(error: unknown) {
  return (
    error instanceof Error &&
    error.message.includes('OPENROUTER_API_KEY is required')
  )
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Request failed'
}

function isAiGeneratedDataError(error: z.ZodError) {
  return error.issues.some((issue) =>
    ['title', 'description', 'confidence', 'sections'].includes(
      String(issue.path[0]),
    ),
  )
}

function isTimeoutError(error: unknown) {
  return (
    (error instanceof DOMException && error.name === 'TimeoutError') ||
    (error instanceof Error &&
      (error.name === 'TimeoutError' ||
        error.message.toLowerCase().includes('timed out')))
  )
}

function isAiQuestionValidationError(error: unknown) {
  return (
    error instanceof Error &&
    (error.message.startsWith('AI did not') ||
      error.message.startsWith('AI returned') ||
      error.message.startsWith('No object generated'))
  )
}

function hasTrustedOrigin(headers: Headers) {
  const origin = headers.get('origin')
  return origin !== null && env.webOrigins.includes(origin)
}

export function registerPracticesRoutes(app: Hono) {
  app.get('/api/student/practice-access', async (c) => {
    const { session, isAllowed } = await getStudentPracticeAccessSession(
      c.req.raw.headers,
    )

    if (!session) {
      return c.json({ message: 'Authentication required' }, 401)
    }

    return c.json({ allowed: isAllowed })
  })

  app.get('/api/student/practices', async (c) => {
    const { session, isAllowed } = await getStudentPracticeAccessSession(
      c.req.raw.headers,
    )

    if (!session) {
      return c.json({ message: 'Authentication required' }, 401)
    }

    if (!isAllowed) {
      return c.json({ message: 'Practice access has not been granted' }, 403)
    }

    const query = studentPracticesQuerySchema.parse(c.req.query())
    return c.json(await listStudentPractices(query, session.user.id))
  })

  app.get('/api/student/practices/:practiceId', async (c) => {
    const { session, isAllowed } = await getStudentPracticeAccessSession(
      c.req.raw.headers,
    )

    if (!session) {
      return c.json({ message: 'Authentication required' }, 401)
    }

    if (!isAllowed) {
      return c.json({ message: 'Practice access has not been granted' }, 403)
    }

    try {
      const practiceId = z.string().uuid().parse(c.req.param('practiceId'))
      return c.json(await getStudentPracticeWorkspace(practiceId))
    } catch (error) {
      if (error instanceof z.ZodError) {
        return c.json(
          { message: 'Invalid practice id', issues: error.issues },
          400,
        )
      }

      const message = getErrorMessage(error)
      if (message === 'Practice was not found') {
        return c.json({ message }, 404)
      }

      if (
        message === 'Only reading practices can be taken right now' ||
        message === 'Practice PDF was not found' ||
        message === 'Practice audio was not found'
      ) {
        return c.json({ message }, 409)
      }

      throw error
    }
  })

  app.post('/api/student/practices/:practiceId/attempts/start', async (c) => {
    const { session, isAllowed } = await getStudentPracticeAccessSession(
      c.req.raw.headers,
    )

    if (!session) {
      return c.json({ message: 'Authentication required' }, 401)
    }

    if (!isAllowed) {
      return c.json({ message: 'Practice access has not been granted' }, 403)
    }

    if (!hasTrustedOrigin(c.req.raw.headers)) {
      return c.json({ message: 'Trusted origin required' }, 403)
    }

    try {
      const practiceId = z.string().uuid().parse(c.req.param('practiceId'))
      return c.json(
        await startStudentPracticeAttempt(practiceId, session.user.id),
      )
    } catch (error) {
      if (error instanceof z.ZodError) {
        return c.json(
          { message: 'Invalid practice id', issues: error.issues },
          400,
        )
      }

      const message = getErrorMessage(error)
      if (message === 'Practice was not found') {
        return c.json({ message }, 404)
      }

      if (
        message === 'Only reading practices can be taken right now' ||
        message === 'Practice PDF was not found' ||
        message === 'Practice audio was not found' ||
        message === 'Practice attempt could not be started'
      ) {
        return c.json({ message }, 409)
      }

      throw error
    }
  })

  app.patch('/api/student/practice-attempts/:attemptId/answers', async (c) => {
    const { session, isAllowed } = await getStudentPracticeAccessSession(
      c.req.raw.headers,
    )

    if (!session) {
      return c.json({ message: 'Authentication required' }, 401)
    }

    if (!isAllowed) {
      return c.json({ message: 'Practice access has not been granted' }, 403)
    }

    if (!hasTrustedOrigin(c.req.raw.headers)) {
      return c.json({ message: 'Trusted origin required' }, 403)
    }

    try {
      const attemptId = z.string().uuid().parse(c.req.param('attemptId'))
      const input = saveStudentAttemptAnswersSchema.parse(await c.req.json())
      return c.json(
        await saveStudentPracticeAnswers(attemptId, session.user.id, input),
      )
    } catch (error) {
      if (error instanceof z.ZodError) {
        return c.json(
          { message: 'Invalid practice answers', issues: error.issues },
          400,
        )
      }

      const message = getErrorMessage(error)
      if (message === 'Practice attempt was not found') {
        return c.json({ message }, 404)
      }

      if (
        message === 'Practice attempt has ended' ||
        message === 'One or more answers do not belong to this practice'
      ) {
        return c.json({ message }, 409)
      }

      throw error
    }
  })

  app.post('/api/student/practice-attempts/:attemptId/submit', async (c) => {
    const { session, isAllowed } = await getStudentPracticeAccessSession(
      c.req.raw.headers,
    )

    if (!session) {
      return c.json({ message: 'Authentication required' }, 401)
    }

    if (!isAllowed) {
      return c.json({ message: 'Practice access has not been granted' }, 403)
    }

    if (!hasTrustedOrigin(c.req.raw.headers)) {
      return c.json({ message: 'Trusted origin required' }, 403)
    }

    try {
      const attemptId = z.string().uuid().parse(c.req.param('attemptId'))
      const input = submitStudentAttemptSchema.parse(await c.req.json())
      return c.json(
        await submitStudentPracticeAttempt(attemptId, session.user.id, input),
      )
    } catch (error) {
      if (error instanceof z.ZodError) {
        return c.json(
          { message: 'Invalid practice submission', issues: error.issues },
          400,
        )
      }

      const message = getErrorMessage(error)
      if (message === 'Practice attempt was not found') {
        return c.json({ message }, 404)
      }

      if (
        message === 'One or more answers do not belong to this practice' ||
        message === 'Practice result is unavailable'
      ) {
        return c.json({ message }, 409)
      }

      throw error
    }
  })

  app.get('/api/student/practice-attempts/:attemptId/result', async (c) => {
    const { session, isAllowed } = await getStudentPracticeAccessSession(
      c.req.raw.headers,
    )

    if (!session) {
      return c.json({ message: 'Authentication required' }, 401)
    }

    if (!isAllowed) {
      return c.json({ message: 'Practice access has not been granted' }, 403)
    }

    try {
      const attemptId = z.string().uuid().parse(c.req.param('attemptId'))
      return c.json(await getStudentPracticeResult(attemptId, session.user.id))
    } catch (error) {
      if (error instanceof z.ZodError) {
        return c.json(
          { message: 'Invalid practice attempt id', issues: error.issues },
          400,
        )
      }

      const message = getErrorMessage(error)
      if (message === 'Practice attempt was not found') {
        return c.json({ message }, 404)
      }

      if (
        message === 'Practice attempt is still active' ||
        message === 'Practice result is unavailable'
      ) {
        return c.json({ message }, 409)
      }

      throw error
    }
  })

  app.get('/api/practices', async (c) => {
    const { session, isAllowed } = await getTeacherAccessSession(
      c.req.raw.headers,
    )

    if (!session) {
      return c.json({ message: 'Authentication required' }, 401)
    }

    if (!isAllowed) {
      return c.json({ message: 'Teacher or admin access required' }, 403)
    }

    const query = practicesQuerySchema.parse(c.req.query())
    return c.json(await listPractices(query))
  })

  app.get('/api/practices/:practiceId/analytics', async (c) => {
    const { session, isAllowed } = await getTeacherAccessSession(
      c.req.raw.headers,
    )
    if (!session) return c.json({ message: 'Authentication required' }, 401)
    if (!isAllowed) {
      return c.json({ message: 'Teacher or admin access required' }, 403)
    }

    try {
      const practiceId = z.string().uuid().parse(c.req.param('practiceId'))
      const query = practiceAnalyticsQuerySchema.parse(c.req.query())
      return c.json(await getPracticeAnalytics(practiceId, query.range))
    } catch (error) {
      if (error instanceof z.ZodError) {
        return c.json(
          { message: 'Invalid analytics request', issues: error.issues },
          400,
        )
      }
      if (getErrorMessage(error) === 'Practice was not found') {
        return c.json({ message: 'Practice was not found' }, 404)
      }
      throw error
    }
  })

  app.get('/api/practices/:practiceId/analytics/attempts', async (c) => {
    const { session, isAllowed } = await getTeacherAccessSession(
      c.req.raw.headers,
    )
    if (!session) return c.json({ message: 'Authentication required' }, 401)
    if (!isAllowed) {
      return c.json({ message: 'Teacher or admin access required' }, 403)
    }

    try {
      const practiceId = z.string().uuid().parse(c.req.param('practiceId'))
      const query = practiceAnalyticsAttemptsQuerySchema.parse(c.req.query())
      return c.json(await listPracticeAnalyticsAttempts(practiceId, query))
    } catch (error) {
      if (error instanceof z.ZodError) {
        return c.json(
          { message: 'Invalid analytics request', issues: error.issues },
          400,
        )
      }
      if (getErrorMessage(error) === 'Practice was not found') {
        return c.json({ message: 'Practice was not found' }, 404)
      }
      throw error
    }
  })

  app.get(
    '/api/practices/:practiceId/analytics/attempts/:attemptId',
    async (c) => {
      const { session, isAllowed } = await getTeacherAccessSession(
        c.req.raw.headers,
      )
      if (!session) return c.json({ message: 'Authentication required' }, 401)
      if (!isAllowed) {
        return c.json({ message: 'Teacher or admin access required' }, 403)
      }

      try {
        const practiceId = z.string().uuid().parse(c.req.param('practiceId'))
        const attemptId = z.string().uuid().parse(c.req.param('attemptId'))
        return c.json(await getPracticeAnalyticsAttempt(practiceId, attemptId))
      } catch (error) {
        if (error instanceof z.ZodError) {
          return c.json(
            { message: 'Invalid analytics request', issues: error.issues },
            400,
          )
        }
        const message = getErrorMessage(error)
        if (
          message === 'Practice was not found' ||
          message === 'Practice attempt was not found'
        ) {
          return c.json({ message }, 404)
        }
        if (
          message === 'Practice attempt is still active' ||
          message === 'Practice result is unavailable'
        ) {
          return c.json({ message }, 409)
        }
        throw error
      }
    },
  )

  app.get('/api/practices/:practiceId', async (c) => {
    const { session, isAllowed } = await getTeacherAccessSession(
      c.req.raw.headers,
    )

    if (!session) {
      return c.json({ message: 'Authentication required' }, 401)
    }

    if (!isAllowed) {
      return c.json({ message: 'Teacher or admin access required' }, 403)
    }

    try {
      const practiceId = z.string().min(1).parse(c.req.param('practiceId'))
      const foundPractice = await getPracticeDetail(practiceId)

      return c.json(foundPractice)
    } catch (error) {
      if (error instanceof z.ZodError) {
        return c.json(
          {
            message: 'Invalid practice id',
            issues: error.issues,
          },
          400,
        )
      }

      if (getErrorMessage(error) === 'Practice was not found') {
        return c.json({ message: 'Practice was not found' }, 404)
      }

      throw error
    }
  })

  app.patch('/api/practices/:practiceId/settings', async (c) => {
    const { session, isAllowed } = await getTeacherAccessSession(
      c.req.raw.headers,
    )

    if (!session) {
      return c.json({ message: 'Authentication required' }, 401)
    }

    if (!isAllowed) {
      return c.json({ message: 'Teacher or admin access required' }, 403)
    }

    try {
      const practiceId = z.string().min(1).parse(c.req.param('practiceId'))
      const input = updatePracticeSettingsSchema.parse(await c.req.json())
      return c.json(await updatePracticeSettings({ practiceId, input }))
    } catch (error) {
      if (error instanceof z.ZodError) {
        return c.json(
          {
            message: 'Invalid practice settings',
            issues: error.issues,
          },
          400,
        )
      }

      const message = getErrorMessage(error)
      if (message === 'Practice was not found') {
        return c.json({ message }, 404)
      }

      if (
        message === 'Add and save a PDF before publishing' ||
        message === 'Generate and save questions before publishing' ||
        message === 'Complete every answer key before publishing' ||
        message ===
          'Listening practices require four parts and exactly 40 questions' ||
        message === 'Add the Listening audio file before publishing' ||
        message === 'Listening questions must be worth one point each'
      ) {
        return c.json({ message }, 409)
      }

      throw error
    }
  })

  app.post('/api/practices', async (c) => {
    const { session, isAllowed } = await getTeacherAccessSession(
      c.req.raw.headers,
    )

    if (!session) {
      return c.json({ message: 'Authentication required' }, 401)
    }

    if (!isAllowed) {
      return c.json({ message: 'Teacher or admin access required' }, 403)
    }

    try {
      const input = createPracticeSchema.parse(await c.req.json())
      const createdPractice = await createPracticeDraft(input, session.user.id)

      return c.json(createdPractice, 201)
    } catch (error) {
      if (error instanceof z.ZodError) {
        return c.json(
          {
            message: 'Invalid practice data',
            issues: error.issues,
          },
          400,
        )
      }

      throw error
    }
  })

  app.post('/api/practices/reading/pdf-import', async (c) => {
    const { session, isAllowed } = await getTeacherAccessSession(
      c.req.raw.headers,
    )

    if (!session) {
      return c.json({ message: 'Authentication required' }, 401)
    }

    if (!isAllowed) {
      return c.json({ message: 'Teacher or admin access required' }, 403)
    }

    const rateLimit = await limitAiGeneration(session.user.id)
    if (!rateLimit.success) {
      c.header(
        'Retry-After',
        String(Math.max(1, Math.ceil((rateLimit.reset - Date.now()) / 1000))),
      )
      return c.json(
        { message: 'Too many AI generation requests. Please try again later.' },
        429,
      )
    }

    try {
      const input = createReadingPracticeFromPdfSchema.parse(await c.req.json())
      const createdPractice = await createReadingPracticeDraftFromPdf(
        input,
        session.user.id,
      )

      return c.json(createdPractice, 201)
    } catch (error) {
      if (error instanceof UploadThingFileNotReadyError) {
        return c.json({ message: error.message }, 409)
      }
      if (error instanceof z.ZodError) {
        if (isAiGeneratedDataError(error)) {
          return c.json(
            {
              message:
                'The AI returned reading practice data in an unsupported format. Please try again.',
              issues: error.issues,
            },
            502,
          )
        }

        return c.json(
          {
            message: 'Invalid PDF import data',
            issues: error.issues,
          },
          400,
        )
      }

      if (isMissingOpenRouterKeyError(error)) {
        return c.json(
          {
            message:
              'OpenRouter is not configured. Add OPENROUTER_API_KEY to the API environment.',
          },
          503,
        )
      }

      if (isAiQuestionValidationError(error)) {
        return c.json({ message: getErrorMessage(error) }, 502)
      }

      if (isTimeoutError(error)) {
        return c.json(
          {
            message:
              'The AI provider timed out while reading the PDF. Please try again.',
          },
          504,
        )
      }

      throw error
    }
  })

  app.get('/api/practices/:practiceId/reading/questions', async (c) => {
    const { session, isAllowed } = await getTeacherAccessSession(
      c.req.raw.headers,
    )

    if (!session) {
      return c.json({ message: 'Authentication required' }, 401)
    }

    if (!isAllowed) {
      return c.json({ message: 'Teacher or admin access required' }, 403)
    }

    const practiceId = z.string().min(1).parse(c.req.param('practiceId'))
    const questions = await getReadingPracticeQuestions(practiceId)

    return c.json(questions)
  })

  app.get('/api/practices/:practiceId/reading/pdf-source', async (c) => {
    const { session, isAllowed } = await getTeacherAccessSession(
      c.req.raw.headers,
    )

    if (!session) {
      return c.json({ message: 'Authentication required' }, 401)
    }

    if (!isAllowed) {
      return c.json({ message: 'Teacher or admin access required' }, 403)
    }

    try {
      const practiceId = z.string().min(1).parse(c.req.param('practiceId'))
      return c.json(await getReadingPdfSource(practiceId))
    } catch (error) {
      if (error instanceof z.ZodError) {
        return c.json(
          {
            message: 'Invalid practice id',
            issues: error.issues,
          },
          400,
        )
      }

      const message = getErrorMessage(error)

      if (
        message === 'Practice was not found' ||
        message === 'PDF import is only available for reading practices'
      ) {
        return c.json(
          { message },
          message === 'Practice was not found' ? 404 : 400,
        )
      }

      throw error
    }
  })

  app.put('/api/practices/:practiceId/reading/pdf-source', async (c) => {
    const { session, isAllowed } = await getTeacherAccessSession(
      c.req.raw.headers,
    )

    if (!session) {
      return c.json({ message: 'Authentication required' }, 401)
    }

    if (!isAllowed) {
      return c.json({ message: 'Teacher or admin access required' }, 403)
    }

    try {
      const practiceId = z.string().min(1).parse(c.req.param('practiceId'))
      const source = importUploadedReadingPdfSchema.parse(await c.req.json())

      return c.json(
        await replaceReadingPdfSource({
          practiceId,
          source,
        }),
      )
    } catch (error) {
      if (error instanceof UploadThingFileNotReadyError) {
        return c.json({ message: error.message }, 409)
      }
      if (error instanceof z.ZodError) {
        return c.json(
          {
            message: 'Invalid PDF source data',
            issues: error.issues,
          },
          400,
        )
      }

      const message = getErrorMessage(error)

      if (
        message === 'Practice was not found' ||
        message === 'PDF import is only available for reading practices'
      ) {
        return c.json(
          { message },
          message === 'Practice was not found' ? 404 : 400,
        )
      }

      throw error
    }
  })

  app.delete('/api/practices/:practiceId/reading/pdf-source', async (c) => {
    const { session, isAllowed } = await getTeacherAccessSession(
      c.req.raw.headers,
    )

    if (!session) {
      return c.json({ message: 'Authentication required' }, 401)
    }

    if (!isAllowed) {
      return c.json({ message: 'Teacher or admin access required' }, 403)
    }

    try {
      const practiceId = z.string().min(1).parse(c.req.param('practiceId'))
      return c.json(await deleteReadingPdfSource(practiceId))
    } catch (error) {
      if (error instanceof z.ZodError) {
        return c.json(
          {
            message: 'Invalid practice id',
            issues: error.issues,
          },
          400,
        )
      }

      const message = getErrorMessage(error)

      if (
        message === 'Practice was not found' ||
        message === 'PDF import is only available for reading practices'
      ) {
        return c.json(
          { message },
          message === 'Practice was not found' ? 404 : 400,
        )
      }

      throw error
    }
  })

  app.post('/api/practices/:practiceId/reading/pdf-import', async (c) => {
    const { session, isAllowed } = await getTeacherAccessSession(
      c.req.raw.headers,
    )

    if (!session) {
      return c.json({ message: 'Authentication required' }, 401)
    }

    if (!isAllowed) {
      return c.json({ message: 'Teacher or admin access required' }, 403)
    }

    const rateLimit = await limitAiGeneration(session.user.id)
    if (!rateLimit.success) {
      c.header(
        'Retry-After',
        String(Math.max(1, Math.ceil((rateLimit.reset - Date.now()) / 1000))),
      )
      return c.json(
        { message: 'Too many AI generation requests. Please try again later.' },
        429,
      )
    }

    try {
      const practiceId = z.string().min(1).parse(c.req.param('practiceId'))
      const input = importUploadedReadingPdfSchema.parse(await c.req.json())
      const importedQuestions = await previewUploadedReadingPdfForPractice({
        practiceId,
        input,
      })

      return c.json(importedQuestions)
    } catch (error) {
      if (error instanceof UploadThingFileNotReadyError) {
        return c.json({ message: error.message }, 409)
      }
      if (error instanceof z.ZodError) {
        if (isAiGeneratedDataError(error)) {
          return c.json(
            {
              message:
                'The AI returned reading practice data in an unsupported format. Please try again.',
              issues: error.issues,
            },
            502,
          )
        }

        return c.json(
          {
            message: 'Invalid practice id',
            issues: error.issues,
          },
          400,
        )
      }

      if (isTimeoutError(error)) {
        return c.json(
          {
            message:
              'The AI provider timed out while reading the PDF. Please try again.',
          },
          504,
        )
      }

      if (isAiQuestionValidationError(error)) {
        return c.json({ message: getErrorMessage(error) }, 502)
      }

      if (isMissingOpenRouterKeyError(error)) {
        return c.json(
          {
            message:
              'OpenRouter is not configured. Add OPENROUTER_API_KEY to the API environment.',
          },
          503,
        )
      }

      const message = getErrorMessage(error)

      if (
        message === 'Practice was not found' ||
        message === 'PDF import is only available for reading practices'
      ) {
        return c.json(
          { message },
          message === 'Practice was not found' ? 404 : 400,
        )
      }

      throw error
    }
  })

  app.put('/api/practices/:practiceId/reading/questions', async (c) => {
    const { session, isAllowed } = await getTeacherAccessSession(
      c.req.raw.headers,
    )

    if (!session) {
      return c.json({ message: 'Authentication required' }, 401)
    }

    if (!isAllowed) {
      return c.json({ message: 'Teacher or admin access required' }, 403)
    }

    try {
      const practiceId = z.string().min(1).parse(c.req.param('practiceId'))
      const input = readingQuestionsDraftSchema.parse(await c.req.json())

      return c.json(
        await replaceReadingPracticeQuestions({
          practiceId,
          input,
        }),
      )
    } catch (error) {
      if (error instanceof z.ZodError) {
        return c.json(
          {
            message: 'Invalid question data',
            issues: error.issues,
          },
          400,
        )
      }

      const message = getErrorMessage(error)

      if (
        message === 'Practice was not found' ||
        message === 'PDF import is only available for reading practices'
      ) {
        return c.json(
          { message },
          message === 'Practice was not found' ? 404 : 400,
        )
      }

      throw error
    }
  })

  app.get('/api/practices/:practiceId/listening/content', async (c) => {
    const { session, isAllowed } = await getTeacherAccessSession(
      c.req.raw.headers,
    )
    if (!session) return c.json({ message: 'Authentication required' }, 401)
    if (!isAllowed) {
      return c.json({ message: 'Teacher or admin access required' }, 403)
    }

    try {
      const practiceId = z.string().uuid().parse(c.req.param('practiceId'))
      return c.json(await getListeningContent(practiceId))
    } catch (error) {
      if (error instanceof z.ZodError) {
        return c.json(
          { message: 'Invalid practice id', issues: error.issues },
          400,
        )
      }
      const message = getErrorMessage(error)
      if (message === 'Practice was not found') {
        return c.json({ message }, 404)
      }
      if (
        message ===
        'Listening content is only available for Listening practices'
      ) {
        return c.json({ message }, 400)
      }
      throw error
    }
  })

  app.post('/api/practices/:practiceId/listening/pdf-import', async (c) => {
    const { session, isAllowed } = await getTeacherAccessSession(
      c.req.raw.headers,
    )
    if (!session) return c.json({ message: 'Authentication required' }, 401)
    if (!isAllowed) {
      return c.json({ message: 'Teacher or admin access required' }, 403)
    }

    const rateLimit = await limitAiGeneration(
      session.user.id,
      'listening-generation',
    )
    if (!rateLimit.success) {
      c.header(
        'Retry-After',
        String(Math.max(1, Math.ceil((rateLimit.reset - Date.now()) / 1000))),
      )
      return c.json(
        { message: 'Too many AI generation requests. Please try again later.' },
        429,
      )
    }

    try {
      const practiceId = z.string().uuid().parse(c.req.param('practiceId'))
      const input = importListeningPracticeSchema.parse(await c.req.json())
      return c.json(
        await previewListeningPracticePdfForPractice({ practiceId, input }),
      )
    } catch (error) {
      if (error instanceof UploadThingFileNotReadyError) {
        return c.json({ message: error.message }, 409)
      }
      if (error instanceof z.ZodError) {
        return c.json(
          { message: 'Invalid Listening PDF data', issues: error.issues },
          400,
        )
      }
      if (isTimeoutError(error)) {
        return c.json(
          {
            message: 'The AI provider timed out while processing the PDF.',
          },
          504,
        )
      }
      if (isMissingOpenRouterKeyError(error)) {
        return c.json(
          { message: 'OpenRouter is not configured for Listening generation.' },
          503,
        )
      }
      if (isAiQuestionValidationError(error)) {
        return c.json({ message: getErrorMessage(error) }, 502)
      }
      const message = getErrorMessage(error)
      if (
        message.startsWith('Audio download') ||
        message.startsWith('Audio transcription') ||
        message.startsWith('Audio file') ||
        message.startsWith('Audio URL') ||
        message.startsWith('Audio format')
      ) {
        return c.json({ message }, 502)
      }
      if (message === 'Practice was not found') {
        return c.json({ message }, 404)
      }
      if (
        message ===
        'Listening content is only available for Listening practices'
      ) {
        return c.json({ message }, 400)
      }
      throw error
    }
  })

  app.post('/api/practices/:practiceId/listening/transcript', async (c) => {
    const { session, isAllowed } = await getTeacherAccessSession(
      c.req.raw.headers,
    )
    if (!session) return c.json({ message: 'Authentication required' }, 401)
    if (!isAllowed) {
      return c.json({ message: 'Teacher or admin access required' }, 403)
    }

    const rateLimit = await limitAiGeneration(
      session.user.id,
      'listening-transcription',
    )
    if (!rateLimit.success) {
      c.header(
        'Retry-After',
        String(Math.max(1, Math.ceil((rateLimit.reset - Date.now()) / 1000))),
      )
      return c.json(
        { message: 'Too many transcription requests. Please try again later.' },
        429,
      )
    }

    try {
      const practiceId = z.string().uuid().parse(c.req.param('practiceId'))
      const input = transcribeListeningAudioSchema.parse(await c.req.json())
      return c.json(
        await transcribeListeningAudioForPractice({ practiceId, input }),
      )
    } catch (error) {
      if (error instanceof UploadThingFileNotReadyError) {
        return c.json({ message: error.message }, 409)
      }
      if (error instanceof z.ZodError) {
        return c.json(
          { message: 'Invalid Listening audio data', issues: error.issues },
          400,
        )
      }
      if (isTimeoutError(error)) {
        return c.json(
          {
            message: 'The AI provider timed out while transcribing the audio.',
          },
          504,
        )
      }
      if (isMissingOpenRouterKeyError(error)) {
        return c.json(
          { message: 'OpenRouter is not configured for transcription.' },
          503,
        )
      }
      const message = getErrorMessage(error)
      if (
        message.startsWith('Audio download') ||
        message.startsWith('Audio transcription') ||
        message.startsWith('Audio file') ||
        message.startsWith('Audio URL') ||
        message.startsWith('Audio format')
      ) {
        return c.json({ message }, 502)
      }
      if (message === 'Practice was not found') {
        return c.json({ message }, 404)
      }
      if (
        message ===
        'Listening content is only available for Listening practices'
      ) {
        return c.json({ message }, 400)
      }
      throw error
    }
  })

  app.post(
    '/api/practices/:practiceId/listening/transcript-format',
    async (c) => {
      const { session, isAllowed } = await getTeacherAccessSession(
        c.req.raw.headers,
      )
      if (!session) return c.json({ message: 'Authentication required' }, 401)
      if (!isAllowed) {
        return c.json({ message: 'Teacher or admin access required' }, 403)
      }

      const rateLimit = await limitAiGeneration(
        session.user.id,
        'listening-transcript-format',
      )
      if (!rateLimit.success) {
        c.header(
          'Retry-After',
          String(Math.max(1, Math.ceil((rateLimit.reset - Date.now()) / 1000))),
        )
        return c.json(
          {
            message:
              'Too many transcript formatting requests. Please try again later.',
          },
          429,
        )
      }

      try {
        const practiceId = z.string().uuid().parse(c.req.param('practiceId'))
        const input = formatListeningTranscriptSchema.parse(await c.req.json())
        return c.json(
          await formatListeningTranscriptForPractice({ practiceId, input }),
        )
      } catch (error) {
        if (error instanceof z.ZodError) {
          return c.json(
            { message: 'Invalid Listening transcript', issues: error.issues },
            400,
          )
        }
        if (isTimeoutError(error)) {
          return c.json(
            { message: 'The AI provider timed out while formatting.' },
            504,
          )
        }
        if (isMissingOpenRouterKeyError(error)) {
          return c.json(
            { message: 'OpenRouter is not configured for formatting.' },
            503,
          )
        }
        const message = getErrorMessage(error)
        if (message === 'Practice was not found') {
          return c.json({ message }, 404)
        }
        if (
          message ===
          'Listening content is only available for Listening practices'
        ) {
          return c.json({ message }, 400)
        }
        if (
          message === 'AI returned invalid transcript Markdown' ||
          message ===
            'AI transcript formatting did not preserve all source content'
        ) {
          return c.json(
            {
              message:
                'The AI could not format this transcript without changing its content. Try again.',
            },
            502,
          )
        }
        throw error
      }
    },
  )

  app.put('/api/practices/:practiceId/listening/content', async (c) => {
    const { session, isAllowed } = await getTeacherAccessSession(
      c.req.raw.headers,
    )
    if (!session) return c.json({ message: 'Authentication required' }, 401)
    if (!isAllowed) {
      return c.json({ message: 'Teacher or admin access required' }, 403)
    }

    try {
      const practiceId = z.string().uuid().parse(c.req.param('practiceId'))
      const input = listeningContentSchema.parse(await c.req.json())
      return c.json(await replaceListeningContent({ practiceId, input }))
    } catch (error) {
      if (error instanceof UploadThingFileNotReadyError) {
        return c.json({ message: error.message }, 409)
      }
      if (error instanceof z.ZodError) {
        return c.json(
          { message: 'Invalid Listening content', issues: error.issues },
          400,
        )
      }
      const message = getErrorMessage(error)
      if (message === 'Practice was not found') {
        return c.json({ message }, 404)
      }
      if (
        message ===
        'Listening content is only available for Listening practices'
      ) {
        return c.json({ message }, 400)
      }
      throw error
    }
  })

  app.put('/api/practices/:practiceId/listening/audio', async (c) => {
    const { session, isAllowed } = await getTeacherAccessSession(
      c.req.raw.headers,
    )
    if (!session) return c.json({ message: 'Authentication required' }, 401)
    if (!isAllowed) {
      return c.json({ message: 'Teacher or admin access required' }, 403)
    }

    try {
      const practiceId = z.string().uuid().parse(c.req.param('practiceId'))
      const input = saveListeningAudioSchema.parse(await c.req.json())
      return c.json(await saveListeningAudioForPractice({ practiceId, input }))
    } catch (error) {
      if (error instanceof UploadThingFileNotReadyError) {
        return c.json({ message: error.message }, 409)
      }
      if (error instanceof z.ZodError) {
        return c.json(
          { message: 'Invalid Listening audio data', issues: error.issues },
          400,
        )
      }
      const message = getErrorMessage(error)
      if (message === 'Practice was not found') {
        return c.json({ message }, 404)
      }
      if (
        message ===
        'Listening content is only available for Listening practices'
      ) {
        return c.json({ message }, 400)
      }
      throw error
    }
  })
}
