import { z } from 'zod'

import { splitAudioIntoChunks, type AudioChunk } from './audio-chunker'
import { env } from '../../lib/env'
import { logger } from '../../lib/logger'

const maxAudioSizeBytes = 100 * 1024 * 1024
const maxDirectAudioSizeBytes = 10 * 1024 * 1024
const maxRedirects = 3
const chunkDurationSeconds = 5 * 60
const transcriptionConcurrency = 3
const maxTranscriptionAttempts = 3
const maxTranscriptCharacters = 100_000
const maxTranscriptParagraphCharacters = 600
const transcriptionResponseSchema = z.object({
  text: z.string().trim().min(1).max(maxTranscriptCharacters),
})

type AudioSource = {
  fileName: string
  fileUrl: string
  durationSeconds?: number
}

class TranscriptionProviderError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'TranscriptionProviderError'
    this.status = status
  }
}

function getErrorMeta(error: unknown) {
  return {
    errorName: error instanceof Error ? error.name : 'UnknownError',
    errorMessage: error instanceof Error ? error.message : String(error),
  }
}

function getProviderError(responseText: string) {
  try {
    const parsed = JSON.parse(responseText) as {
      error?: { message?: unknown; code?: unknown; metadata?: unknown }
      message?: unknown
    }
    return {
      message:
        typeof parsed.error?.message === 'string'
          ? parsed.error.message.slice(0, 2_000)
          : typeof parsed.message === 'string'
            ? parsed.message.slice(0, 2_000)
            : responseText.slice(0, 2_000),
      code: parsed.error?.code,
      metadata:
        parsed.error?.metadata === undefined
          ? undefined
          : JSON.stringify(parsed.error.metadata).slice(0, 2_000),
    }
  } catch {
    return { message: responseText.slice(0, 2_000) }
  }
}

function isTrustedUploadThingUrl(value: string) {
  const url = new URL(value)
  return (
    url.protocol === 'https:' &&
    env.uploadThingAllowedHosts.some(
      (host) => url.hostname === host || url.hostname.endsWith(`.${host}`),
    )
  )
}

function getAudioFormat(fileName: string) {
  const extension = fileName.split('.').pop()?.toLowerCase()
  if (
    extension === 'mp3' ||
    extension === 'm4a' ||
    extension === 'wav' ||
    extension === 'ogg' ||
    extension === 'aac'
  ) {
    return extension
  }
  throw new Error(`Audio format is not supported: ${fileName}`)
}

function splitLongTranscriptSentence(sentence: string) {
  const words = sentence.split(/\s+/)
  const chunks: string[] = []
  let current = ''

  for (const word of words) {
    const next = current ? `${current} ${word}` : word
    if (current && next.length > maxTranscriptParagraphCharacters) {
      chunks.push(current)
      current = word
    } else {
      current = next
    }
  }

  if (current) chunks.push(current)
  return chunks
}

function splitTranscriptLine(line: string) {
  const sentences = line
    .trim()
    .replace(/[ \t]+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .flatMap((sentence) => splitLongTranscriptSentence(sentence))
  const paragraphs: string[] = []
  let current = ''

  for (const sentence of sentences) {
    const next = current ? `${current} ${sentence}` : sentence
    if (current && next.length > maxTranscriptParagraphCharacters) {
      paragraphs.push(current)
      current = sentence
    } else {
      current = next
    }
  }

  if (current) paragraphs.push(current)
  return paragraphs
}

export function formatListeningTranscript(transcript: string) {
  const formatted = transcript
    .replace(/\r\n?/g, '\n')
    .split(/\n+/)
    .flatMap((line) => splitTranscriptLine(line))
    .filter(Boolean)
    .join('\n\n')

  return formatted.slice(0, maxTranscriptCharacters).trim()
}

async function downloadAudio(url: string, redirectCount = 0) {
  const startedAt = performance.now()
  const hostname = new URL(url).hostname
  if (!isTrustedUploadThingUrl(url)) {
    logger.warn('Listening audio download rejected', {
      hostname,
      redirectCount,
      reason: 'untrusted-host',
    })
    throw new Error('Audio URL is not hosted by the configured upload provider')
  }

  logger.info('Listening audio download started', { hostname, redirectCount })
  const response = await fetch(url, {
    redirect: 'manual',
    signal: AbortSignal.timeout(30_000),
  })

  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get('location')
    logger.info('Listening audio download redirected', {
      hostname,
      status: response.status,
      redirectCount,
      hasLocation: Boolean(location),
      durationMs: Math.round(performance.now() - startedAt),
    })
    if (!location || redirectCount >= maxRedirects) {
      throw new Error('Audio download redirected to an unsupported location')
    }
    return downloadAudio(new URL(location, url).toString(), redirectCount + 1)
  }

  if (!response.ok) {
    logger.error('Listening audio download failed', {
      hostname,
      status: response.status,
      redirectCount,
      durationMs: Math.round(performance.now() - startedAt),
    })
    throw new Error(`Audio download failed with status ${response.status}`)
  }

  const declaredSize = Number(response.headers.get('content-length') ?? 0)
  if (declaredSize > maxAudioSizeBytes) {
    logger.warn('Listening audio download exceeded processing limit', {
      hostname,
      declaredSizeBytes: declaredSize,
      maxSizeBytes: maxAudioSizeBytes,
    })
    throw new Error('Audio file exceeds the 100 MB processing limit')
  }

  const bytes = new Uint8Array(await response.arrayBuffer())
  if (bytes.byteLength < 1 || bytes.byteLength > maxAudioSizeBytes) {
    logger.warn('Listening audio download produced an invalid size', {
      hostname,
      downloadedSizeBytes: bytes.byteLength,
      maxSizeBytes: maxAudioSizeBytes,
    })
    throw new Error('Audio file must be between 1 byte and 100 MB')
  }
  logger.success('Listening audio download completed', {
    hostname,
    downloadedSizeBytes: bytes.byteLength,
    declaredSizeBytes: declaredSize || null,
    durationMs: Math.round(performance.now() - startedAt),
  })
  return bytes
}

function shouldRetryTranscription(error: unknown) {
  return (
    (error instanceof TranscriptionProviderError &&
      (error.status === 429 || error.status >= 500)) ||
    (error instanceof DOMException && error.name === 'TimeoutError') ||
    (error instanceof Error &&
      (error.name === 'TimeoutError' || error.name === 'TypeError'))
  )
}

async function requestChunkTranscription(
  chunk: AudioChunk,
  chunkIndex: number,
  totalChunks: number,
) {
  const audioFormat = getAudioFormat(chunk.fileName)

  for (let attempt = 1; attempt <= maxTranscriptionAttempts; attempt += 1) {
    const requestStartedAt = performance.now()
    try {
      logger.info('Listening transcription chunk request started', {
        model: env.openRouterListeningTranscriptionModel,
        chunk: chunkIndex + 1,
        totalChunks,
        attempt,
        audioFormat,
        audioSizeBytes: chunk.bytes.byteLength,
        encodedSizeBytes: Math.ceil(chunk.bytes.byteLength / 3) * 4,
      })
      const response = await fetch(
        'https://openrouter.ai/api/v1/audio/transcriptions',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${env.openRouterApiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': env.openRouterAppUrl,
            'X-Title': env.openRouterAppName,
          },
          body: JSON.stringify({
            model: env.openRouterListeningTranscriptionModel,
            input_audio: {
              data: Buffer.from(chunk.bytes).toString('base64'),
              format: audioFormat,
            },
            language: 'en',
          }),
          signal: AbortSignal.timeout(120_000),
        },
      )
      const responseText = await response.text()
      const responseMeta = {
        model: env.openRouterListeningTranscriptionModel,
        chunk: chunkIndex + 1,
        totalChunks,
        attempt,
        status: response.status,
        generationId: response.headers.get('x-generation-id'),
        requestId:
          response.headers.get('x-request-id') ??
          response.headers.get('cf-ray'),
        contentType: response.headers.get('content-type'),
        durationMs: Math.round(performance.now() - requestStartedAt),
      }

      if (!response.ok) {
        logger.error('Listening transcription provider rejected chunk', {
          ...responseMeta,
          providerError: getProviderError(responseText),
        })
        throw new TranscriptionProviderError(
          `Audio transcription failed for chunk ${chunkIndex + 1} with status ${response.status}`,
          response.status,
        )
      }

      const transcript = transcriptionResponseSchema.parse(
        JSON.parse(responseText),
      ).text
      logger.success('Listening transcription chunk completed', {
        ...responseMeta,
        transcriptCharacters: transcript.length,
      })
      return transcript
    } catch (error) {
      const willRetry =
        attempt < maxTranscriptionAttempts && shouldRetryTranscription(error)
      logger[willRetry ? 'warn' : 'error'](
        willRetry
          ? 'Listening transcription chunk will retry'
          : 'Listening transcription chunk failed',
        {
          model: env.openRouterListeningTranscriptionModel,
          chunk: chunkIndex + 1,
          totalChunks,
          attempt,
          durationMs: Math.round(performance.now() - requestStartedAt),
          ...getErrorMeta(error),
        },
      )
      if (!willRetry) throw error
      await Bun.sleep(attempt * 1_000)
    }
  }

  throw new Error(`Audio transcription failed for chunk ${chunkIndex + 1}`)
}

async function transcribeChunks(chunks: AudioChunk[]) {
  const transcripts = new Array<string>(chunks.length)
  let nextChunkIndex = 0

  async function worker() {
    while (nextChunkIndex < chunks.length) {
      const chunkIndex = nextChunkIndex
      nextChunkIndex += 1
      transcripts[chunkIndex] = await requestChunkTranscription(
        chunks[chunkIndex]!,
        chunkIndex,
        chunks.length,
      )
    }
  }

  await Promise.all(
    Array.from(
      { length: Math.min(transcriptionConcurrency, chunks.length) },
      () => worker(),
    ),
  )
  return transcripts.join('\n\n')
}

export async function transcribeListeningAudio(source: AudioSource) {
  if (!env.openRouterApiKey) {
    throw new Error('OPENROUTER_API_KEY is required for AI practice import')
  }

  const startedAt = performance.now()

  try {
    logger.info('Listening transcription started', {
      fileName: source.fileName,
      model: env.openRouterListeningTranscriptionModel,
      audioHost: new URL(source.fileUrl).hostname,
    })
    const audioBytes = await downloadAudio(source.fileUrl)
    const requiresChunking =
      audioBytes.byteLength > maxDirectAudioSizeBytes ||
      (source.durationSeconds ?? 0) > chunkDurationSeconds
    const chunks = requiresChunking
      ? await splitAudioIntoChunks(
          audioBytes,
          source.fileName,
          chunkDurationSeconds,
        )
      : [{ fileName: source.fileName, bytes: audioBytes }]
    logger.info('Listening audio prepared for transcription', {
      fileName: source.fileName,
      originalSizeBytes: audioBytes.byteLength,
      durationSeconds: source.durationSeconds ?? null,
      wasChunked: requiresChunking,
      chunks: chunks.length,
      chunkSizeBytes: chunks.map((chunk) => chunk.bytes.byteLength),
    })
    const transcript = formatListeningTranscript(
      transcriptionResponseSchema.parse({
        text: await transcribeChunks(chunks),
      }).text,
    )
    logger.success('Listening transcription completed', {
      fileName: source.fileName,
      model: env.openRouterListeningTranscriptionModel,
      chunks: chunks.length,
      durationMs: Math.round(performance.now() - startedAt),
      transcriptCharacters: transcript.length,
    })
    return transcript
  } catch (error) {
    logger.error('Listening transcription failed', {
      fileName: source.fileName,
      model: env.openRouterListeningTranscriptionModel,
      durationMs: Math.round(performance.now() - startedAt),
      ...getErrorMeta(error),
    })
    throw error
  }
}
