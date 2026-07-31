import { expect, test } from 'bun:test'

Object.assign(Bun.env, {
  DATABASE_URL: 'https://database.example.com',
  BETTER_AUTH_SECRET: 'test-secret-that-is-at-least-32-characters',
  GOOGLE_CLIENT_ID: 'test-client',
  GOOGLE_CLIENT_SECRET: 'test-secret',
  OPENROUTER_API_KEY: 'test-openrouter-key',
  UPLOADTHING_TOKEN: 'test-token',
  UPLOADTHING_ALLOWED_HOSTS: 'ufs.sh,utfs.io',
})

const { formatListeningTranscript, transcribeListeningAudio } =
  await import('./openrouter-transcription')

function createSilentWav(durationSeconds: number) {
  const sampleRate = 8_000
  const dataSize = Math.ceil(durationSeconds * sampleRate) * 2
  const buffer = new ArrayBuffer(44 + dataSize)
  const view = new DataView(buffer)
  const writeText = (offset: number, value: string) => {
    for (const [index, character] of [...value].entries()) {
      view.setUint8(offset + index, character.charCodeAt(0))
    }
  }

  writeText(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeText(8, 'WAVE')
  writeText(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeText(36, 'data')
  view.setUint32(40, dataSize, true)
  return new Uint8Array(buffer)
}

test('downloads trusted audio and sends it to OpenRouter transcription', async () => {
  const originalFetch = globalThis.fetch
  const requests: Array<{ url: string; init?: RequestInit }> = []

  globalThis.fetch = Object.assign(
    async (
      input: Parameters<typeof fetch>[0],
      init?: Parameters<typeof fetch>[1],
    ) => {
      const url = String(input)
      requests.push({ url, init })
      if (requests.length === 1) {
        return new Response(new Uint8Array([1, 2, 3]), {
          headers: { 'content-length': '3' },
        })
      }
      return Response.json({ text: 'Welcome to the listening test.' })
    },
    { preconnect: originalFetch.preconnect },
  )

  try {
    await expect(
      transcribeListeningAudio({
        fileName: 'part-1.mp3',
        fileUrl: 'https://ufs.sh/f/part-1.mp3',
      }),
    ).resolves.toBe('Welcome to the listening test.')

    expect(requests.map((request) => request.url)).toEqual([
      'https://ufs.sh/f/part-1.mp3',
      'https://openrouter.ai/api/v1/audio/transcriptions',
    ])
    const payload = JSON.parse(String(requests[1]?.init?.body)) as {
      input_audio: { data: string; format: string }
      language: string
      model: string
    }
    expect(payload.input_audio).toEqual({ data: 'AQID', format: 'mp3' })
    expect(payload.language).toBe('en')
    expect(payload.model).toBe('nvidia/parakeet-tdt-0.6b-v3')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('formats long transcript text into readable paragraphs without changing its words', () => {
  const sentence =
    'The speaker explains the registration process and confirms the details.'
  const rawTranscript = Array.from({ length: 24 }, () => sentence).join(' ')
  const formattedTranscript = formatListeningTranscript(rawTranscript)

  expect(formattedTranscript).toContain('\n\n')
  expect(formattedTranscript.replace(/\s+/g, ' ')).toBe(rawTranscript)
  expect(
    formattedTranscript
      .split('\n\n')
      .every((paragraph) => paragraph.length <= 600),
  ).toBe(true)
})

test('preserves provider speaker and part line breaks as separate paragraphs', () => {
  expect(
    formatListeningTranscript(
      'Part 1\nAgent: Good morning.\nCaller: I would like to register.',
    ),
  ).toBe('Part 1\n\nAgent: Good morning.\n\nCaller: I would like to register.')
})

test('rejects untrusted audio URLs before downloading them', async () => {
  await expect(
    transcribeListeningAudio({
      fileName: 'part-1.mp3',
      fileUrl: 'https://example.com/part-1.mp3',
    }),
  ).rejects.toThrow('configured upload provider')
})

test('automatically transcribes long audio in ordered chunks', async () => {
  const originalFetch = globalThis.fetch
  const audio = createSilentWav(301)
  let transcriptionRequest = 0

  globalThis.fetch = Object.assign(
    async (input: Parameters<typeof fetch>[0]) => {
      if (String(input).includes('ufs.sh')) {
        return new Response(audio, {
          headers: { 'content-length': String(audio.byteLength) },
        })
      }
      transcriptionRequest += 1
      return Response.json({ text: `Transcript ${transcriptionRequest}` })
    },
    { preconnect: originalFetch.preconnect },
  )

  try {
    await expect(
      transcribeListeningAudio({
        fileName: 'listening.wav',
        fileUrl: 'https://ufs.sh/f/listening.wav',
        durationSeconds: 301,
      }),
    ).resolves.toBe('Transcript 1\n\nTranscript 2')
    expect(transcriptionRequest).toBe(2)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('rejects audio larger than 100 MB before transcription', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = Object.assign(
    async () =>
      new Response(null, {
        headers: { 'content-length': String(100 * 1024 * 1024 + 1) },
      }),
    { preconnect: originalFetch.preconnect },
  )

  try {
    await expect(
      transcribeListeningAudio({
        fileName: 'listening.mp3',
        fileUrl: 'https://ufs.sh/f/listening.mp3',
      }),
    ).rejects.toThrow('100 MB processing limit')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('logs the provider error details when transcription returns 502', async () => {
  const originalFetch = globalThis.fetch
  const originalConsoleInfo = console.info
  const logLines: string[] = []
  let requestCount = 0

  console.info = (...values: unknown[]) => {
    logLines.push(values.map(String).join(' '))
  }
  globalThis.fetch = Object.assign(
    async () => {
      requestCount += 1
      if (requestCount === 1) {
        return new Response(new Uint8Array([1, 2, 3]), {
          headers: { 'content-length': '3' },
        })
      }
      return Response.json(
        {
          error: {
            message: 'Upstream transcription provider unavailable',
            code: 502,
          },
        },
        {
          status: 502,
          headers: { 'x-request-id': 'request-123' },
        },
      )
    },
    { preconnect: originalFetch.preconnect },
  )

  try {
    await expect(
      transcribeListeningAudio({
        fileName: 'listening.mp3',
        fileUrl: 'https://ufs.sh/f/listening.mp3',
      }),
    ).rejects.toThrow('status 502')
    expect(logLines.join('\n')).toContain(
      'Upstream transcription provider unavailable',
    )
    expect(logLines.join('\n')).toContain('request-123')
  } finally {
    globalThis.fetch = originalFetch
    console.info = originalConsoleInfo
  }
})
