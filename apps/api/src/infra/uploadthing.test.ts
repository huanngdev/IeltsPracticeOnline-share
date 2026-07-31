import { afterEach, beforeEach, expect, test } from 'bun:test'

Object.assign(Bun.env, {
  DATABASE_URL: 'postgresql://user:password@localhost:5432/test',
  BETTER_AUTH_SECRET: 'test-secret-that-is-at-least-32-characters',
  GOOGLE_CLIENT_ID: 'test-client',
  GOOGLE_CLIENT_SECRET: 'test-secret',
  OPENROUTER_API_KEY: 'test-openrouter-key',
  UPLOADTHING_TOKEN: 'test-token',
  UPLOADTHING_ALLOWED_HOSTS: 'ufs.sh,utfs.io',
})

const {
  assertUploadThingDeleteSucceeded,
  assertUploadThingFileUploaded,
  UploadThingFileNotReadyError,
} = await import('./uploadthing')
const originalFetch = globalThis.fetch

beforeEach(() => {
  globalThis.fetch = Object.assign(
    async () =>
      new Response(new Uint8Array([1]), {
        status: 206,
        headers: {
          'content-range': 'bytes 0-0/1024',
          'content-type': 'application/pdf',
        },
      }),
    { preconnect: originalFetch.preconnect },
  )
})

afterEach(() => {
  globalThis.fetch = originalFetch
})

test('accepts a completed direct UploadThing upload', async () => {
  await expect(
    assertUploadThingFileUploaded({
      fileUrl: 'https://ufs.sh/f/pdf-key',
      uploadThingKey: 'pdf-key',
      kind: 'pdf',
    }),
  ).resolves.toBeUndefined()
})

test('rejects metadata before the UploadThing file is available', async () => {
  globalThis.fetch = Object.assign(
    async () => new Response(null, { status: 404 }),
    { preconnect: originalFetch.preconnect },
  )

  await expect(
    assertUploadThingFileUploaded({
      fileUrl: 'https://ufs.sh/f/audio-key',
      uploadThingKey: 'audio-key',
      kind: 'audio',
    }),
  ).rejects.toBeInstanceOf(UploadThingFileNotReadyError)
})

test('rejects a URL that does not match its UploadThing key', async () => {
  await expect(
    assertUploadThingFileUploaded({
      fileUrl: 'https://ufs.sh/f/another-key',
      uploadThingKey: 'pdf-key',
      kind: 'pdf',
    }),
  ).rejects.toThrow('does not match')
})

test('rejects an unsuccessful UploadThing deletion response', () => {
  expect(() =>
    assertUploadThingDeleteSucceeded({ success: false, deletedCount: 0 }),
  ).toThrow('did not delete')

  expect(() =>
    assertUploadThingDeleteSucceeded({ success: true, deletedCount: 0 }),
  ).not.toThrow()
})
