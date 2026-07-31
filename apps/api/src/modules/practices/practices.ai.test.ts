import { describe, expect, test } from 'bun:test'

Object.assign(Bun.env, {
  DATABASE_URL: 'https://database.example.com',
  BETTER_AUTH_SECRET: 'test-secret-that-is-at-least-32-characters',
  GOOGLE_CLIENT_ID: 'test-client',
  GOOGLE_CLIENT_SECRET: 'test-secret',
  UPLOADTHING_TOKEN: 'test-token',
})

const {
  buildListeningTranscriptContext,
  doesFormattedTranscriptPreserveSource,
  listeningTranscriptFormatSystemPrompt,
} = await import('./practices.ai')

describe('Listening AI evidence', () => {
  test('labels the single full-test transcript', () => {
    const context = buildListeningTranscriptContext('full recording')

    expect(context).toContain('Full IELTS Listening test transcript')
    expect(context).toContain('full recording')
  })

  test('formats transcripts without changing answer-bearing content', () => {
    expect(listeningTranscriptFormatSystemPrompt).toContain(
      'preserve every spoken word',
    )
    expect(listeningTranscriptFormatSystemPrompt).toContain(
      'Never summarize, omit, paraphrase',
    )
    expect(listeningTranscriptFormatSystemPrompt).toContain(
      'Return only clean Markdown',
    )
    expect(listeningTranscriptFormatSystemPrompt).toContain('## Part 1')
  })

  test('detects content removed by transcript formatting', () => {
    const source = 'The appointment is at 14 King Street at 9:30.'

    expect(
      doesFormattedTranscriptPreserveSource(
        source,
        '## Part 1\n\n**Agent:** The appointment is at 14 King Street at 9:30.',
      ),
    ).toBe(true)
    expect(
      doesFormattedTranscriptPreserveSource(
        source,
        '## Part 1\n\n**Agent:** The appointment is at King Street.',
      ),
    ).toBe(false)
  })

  test('ignores Markdown headings and speaker labels on repeated formatting', () => {
    const source =
      '## Part 1\n\n**Speaker 1:** The appointment is at 14 King Street.'
    const reformatted =
      '## Section 1\n\n**Receptionist:** The appointment is at 14 King Street.'

    expect(doesFormattedTranscriptPreserveSource(source, reformatted)).toBe(
      true,
    )
    expect(
      doesFormattedTranscriptPreserveSource(
        source,
        '## Section 1\n\n**Receptionist:** The appointment is at King Street.',
      ),
    ).toBe(false)
  })
})
