import {
  UploadThingError,
  UTApi,
  createRouteHandler,
  createUploadthing,
} from 'uploadthing/server'
import type { FileRouter } from 'uploadthing/server'

import { getTeacherAccessSession } from './auth/role-access'
import { env } from '../lib/env'
import { logger } from '../lib/logger'

const uploadthing = createUploadthing()
const maxListeningAudioSizeBytes = 100 * 1024 * 1024
const maxReadingPdfSizeBytes = 32 * 1024 * 1024

export class UploadThingFileNotReadyError extends Error {
  constructor(message = 'The UploadThing file upload is not complete') {
    super(message)
    this.name = 'UploadThingFileNotReadyError'
  }
}

type CompletedUpload = {
  fileUrl: string
  uploadThingKey: string
  kind: 'pdf' | 'audio'
}

function getUploadedFileSize(response: Response) {
  const contentRange = response.headers.get('content-range')
  const rangeSize = contentRange?.match(/\/(\d+)$/)?.[1]
  return Number(rangeSize ?? response.headers.get('content-length') ?? 0)
}

export async function assertUploadThingFileUploaded({
  fileUrl,
  uploadThingKey,
  kind,
}: CompletedUpload) {
  const url = new URL(fileUrl)
  const pathKey = decodeURIComponent(
    url.pathname.split('/').filter(Boolean).at(-1) ?? '',
  )
  if (pathKey !== uploadThingKey) {
    throw new UploadThingFileNotReadyError(
      'The UploadThing file URL does not match its upload key',
    )
  }

  let response: Response
  try {
    response = await fetch(url, {
      headers: { Range: 'bytes=0-0' },
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    })
  } catch {
    throw new UploadThingFileNotReadyError()
  }

  await response.body?.cancel()
  if (!response.ok) throw new UploadThingFileNotReadyError()

  const contentType = response.headers.get('content-type')?.toLowerCase() ?? ''
  const fileSize = getUploadedFileSize(response)
  const maxSize =
    kind === 'pdf' ? maxReadingPdfSizeBytes : maxListeningAudioSizeBytes
  if (fileSize < 1 || fileSize > maxSize) {
    throw new UploadThingFileNotReadyError(
      `The uploaded ${kind === 'pdf' ? 'PDF' : 'audio'} has an invalid size`,
    )
  }
  if (
    (kind === 'pdf' && !contentType.includes('application/pdf')) ||
    (kind === 'audio' && !contentType.startsWith('audio/'))
  ) {
    throw new UploadThingFileNotReadyError(
      `The uploaded file is not valid ${kind === 'pdf' ? 'PDF' : 'audio'} content`,
    )
  }
}

export const uploadThingApi = new UTApi({
  token: env.uploadThingToken,
})

export function assertUploadThingDeleteSucceeded(result: {
  success: boolean
  deletedCount: number
}) {
  if (!result.success) {
    throw new Error('UploadThing did not delete the requested files')
  }
}

export async function deleteUploadThingFiles(fileKeys: string | string[]) {
  const keys = [...new Set(Array.isArray(fileKeys) ? fileKeys : [fileKeys])]
  if (keys.length === 0) return { success: true, deletedCount: 0 }

  let lastError: unknown
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const result = await uploadThingApi.deleteFiles(keys, {
        keyType: 'fileKey',
      })
      assertUploadThingDeleteSucceeded(result)
      logger.success('UploadThing file cleanup completed', {
        fileKeys: keys,
        requestedCount: keys.length,
        deletedCount: result.deletedCount,
        attempt,
      })
      return result
    } catch (error) {
      lastError = error
      logger[attempt < 3 ? 'warn' : 'error'](
        attempt < 3
          ? 'UploadThing file cleanup will retry'
          : 'UploadThing file cleanup failed',
        {
          fileKeys: keys,
          requestedCount: keys.length,
          attempt,
          error: error instanceof Error ? error.message : String(error),
        },
      )
      if (attempt < 3) await Bun.sleep(attempt * 250)
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('UploadThing file cleanup failed')
}

export const uploadRouter = {
  readingPdf: uploadthing({
    pdf: {
      maxFileSize: '32MB',
      maxFileCount: 1,
    },
  })
    .middleware(async ({ req }) => {
      const { session, isAllowed } = await getTeacherAccessSession(req.headers)

      if (!session) {
        throw new UploadThingError({
          code: 'FORBIDDEN',
          message: 'Authentication required',
        })
      }

      if (!isAllowed) {
        throw new UploadThingError({
          code: 'FORBIDDEN',
          message: 'Teacher or admin access required',
        })
      }

      return {
        userId: session.user.id,
      }
    })
    .onUploadComplete(({ file, metadata }) => ({
      uploadedBy: metadata.userId,
      key: file.key,
      url: file.ufsUrl,
      name: file.name,
      size: file.size,
    })),
  listeningAudio: uploadthing({
    audio: {
      maxFileSize: '128MB',
      maxFileCount: 1,
    },
  })
    .middleware(async ({ req, files }) => {
      const { session, isAllowed } = await getTeacherAccessSession(req.headers)

      if (!session) {
        throw new UploadThingError({
          code: 'FORBIDDEN',
          message: 'Authentication required',
        })
      }

      if (!isAllowed) {
        throw new UploadThingError({
          code: 'FORBIDDEN',
          message: 'Teacher or admin access required',
        })
      }

      if (files.some((file) => file.size > maxListeningAudioSizeBytes)) {
        throw new UploadThingError({
          code: 'BAD_REQUEST',
          message: 'Listening audio cannot exceed 100 MB',
        })
      }

      return { userId: session.user.id }
    })
    .onUploadComplete(async ({ file, metadata }) => {
      if (file.size > maxListeningAudioSizeBytes) {
        await deleteUploadThingFiles(file.key)
        throw new UploadThingError({
          code: 'BAD_REQUEST',
          message: 'Listening audio cannot exceed 100 MB',
        })
      }

      return {
        uploadedBy: metadata.userId,
        key: file.key,
        url: file.ufsUrl,
        name: file.name,
        size: file.size,
      }
    }),
} satisfies FileRouter

export type UploadRouter = typeof uploadRouter

export const uploadThingHandler = createRouteHandler({
  router: uploadRouter,
  config: {
    token: env.uploadThingToken,
  },
})
