import { describe, expect, test } from 'bun:test'

Object.assign(Bun.env, {
  DATABASE_URL: 'https://database.example.com',
  BETTER_AUTH_SECRET: 'test-secret-that-is-at-least-32-characters',
  GOOGLE_CLIENT_ID: 'test-client',
  GOOGLE_CLIENT_SECRET: 'test-secret',
  UPLOADTHING_TOKEN: 'test-token',
  UPLOADTHING_ALLOWED_HOSTS: 'ufs.sh,utfs.io',
})

const {
  formatListeningTranscriptSchema,
  importListeningPracticeSchema,
  listeningContentSchema,
  saveListeningAudioSchema,
  transcribeListeningAudioSchema,
  updatePracticeSettingsSchema,
} = await import('./practices.schema')

describe('practice settings schema', () => {
  test('accepts archived as a managed practice status', () => {
    expect(
      updatePracticeSettingsSchema.safeParse({
        title: 'Archived practice',
        description: '',
        difficulty: 'medium',
        readingModule: 'academic',
        isFree: true,
        priceVnd: 0,
        timerSeconds: 3600,
        status: 'archived',
      }).success,
    ).toBe(true)
  })
})

function question(number: number) {
  return {
    id: `question-${number}`,
    number,
    answer: `answer ${number}`,
  }
}

function content() {
  return {
    pdfSource: {
      fileUrl: 'https://ufs.sh/f/pdf-key',
      fileName: 'listening.pdf',
      uploadThingKey: 'pdf-key',
    },
    model: 'test-model',
    confidence: 90,
    transcriptText: 'Full test transcript',
    audioSource: {
      fileName: 'listening.mp3',
      fileUrl: 'https://ufs.sh/f/audio-key',
      uploadThingKey: 'audio-key',
      durationSeconds: 2400,
    },
    sections: [
      {
        id: 'section-1',
        title: 'Part 1',
        questionGroups: [
          {
            id: 'group-1',
            title: 'Questions 1-2',
            questionType: 'form_completion' as const,
            interactionType: 'text' as const,
            startQuestionNumber: 1,
            endQuestionNumber: 2,
            questions: [question(1), question(2)],
          },
        ],
      },
    ],
  }
}

describe('listening content schema', () => {
  test('accepts trusted PDF and audio metadata', () => {
    expect(listeningContentSchema.safeParse(content()).success).toBe(true)
  })

  test('rejects untrusted media URLs', () => {
    const input = content()
    input.audioSource!.fileUrl = 'https://example.com/audio.mp3'

    expect(listeningContentSchema.safeParse(input).success).toBe(false)
  })

  test('rejects duplicate question numbers across groups', () => {
    const input = content()
    input.sections.push({
      ...input.sections[0]!,
      id: 'section-2',
      title: 'Part 2',
      questionGroups: [
        {
          ...input.sections[0]!.questionGroups[0]!,
          id: 'group-2',
        },
      ],
    })

    expect(listeningContentSchema.safeParse(input).success).toBe(false)
  })

  test('rejects invalid audio duration', () => {
    const input = content()
    input.audioSource!.durationSeconds = 0

    expect(listeningContentSchema.safeParse(input).success).toBe(false)
  })

  test('validates audio-only saves with the same trusted metadata', () => {
    const audioSource = content().audioSource!

    expect(saveListeningAudioSchema.safeParse({ audioSource }).success).toBe(
      true,
    )
    expect(
      saveListeningAudioSchema.safeParse({
        audioSource: {
          ...audioSource,
          fileUrl: 'https://example.com/test.mp3',
        },
      }).success,
    ).toBe(false)
  })

  test('rejects unsupported audio file names', () => {
    const input = content()
    input.audioSource!.fileName = 'listening.pdf'

    expect(listeningContentSchema.safeParse(input).success).toBe(false)
  })

  test('rejects metadata when the UploadThing URL and key do not match', () => {
    const input = content()
    input.audioSource!.uploadThingKey = 'different-key'

    expect(listeningContentSchema.safeParse(input).success).toBe(false)
  })
})

describe('Listening AI import schema', () => {
  const source = content().pdfSource
  const audioSource = content().audioSource!

  test('requires one trusted full-test audio source', () => {
    expect(
      importListeningPracticeSchema.safeParse({
        source,
        audioSource,
        transcriptText: 'Full test transcript',
      }).success,
    ).toBe(true)

    expect(
      importListeningPracticeSchema.safeParse({
        source,
        audioSource,
      }).success,
    ).toBe(false)
  })

  test('rejects an untrusted audio source before AI processing', () => {
    expect(
      importListeningPracticeSchema.safeParse({
        source,
        audioSource: {
          ...audioSource,
          fileUrl: 'https://example.com/part.mp3',
        },
        transcriptText: 'Full test transcript',
      }).success,
    ).toBe(false)
  })

  test('validates transcription input independently from PDF generation', () => {
    expect(
      transcribeListeningAudioSchema.safeParse({ audioSource }).success,
    ).toBe(true)
    expect(
      transcribeListeningAudioSchema.safeParse({
        audioSource: {
          ...audioSource,
          fileUrl: 'https://example.com/test.mp3',
        },
      }).success,
    ).toBe(false)
  })
})

describe('Listening transcript formatting schema', () => {
  test('requires a nonblank bounded transcript', () => {
    expect(
      formatListeningTranscriptSchema.safeParse({
        transcriptText: 'Speaker: Welcome to the test.',
      }).success,
    ).toBe(true)
    expect(
      formatListeningTranscriptSchema.safeParse({ transcriptText: '   ' })
        .success,
    ).toBe(false)
    expect(
      formatListeningTranscriptSchema.safeParse({
        transcriptText: 'a'.repeat(100_001),
      }).success,
    ).toBe(false)
  })
})
