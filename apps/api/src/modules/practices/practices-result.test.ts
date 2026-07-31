import { describe, expect, test } from 'bun:test'

Object.assign(Bun.env, {
  DATABASE_URL: 'postgresql://user:password@database.example.com/ielts',
  BETTER_AUTH_SECRET: 'test-secret-that-is-at-least-32-characters',
  GOOGLE_CLIENT_ID: 'test-client',
  GOOGLE_CLIENT_SECRET: 'test-secret',
  UPLOADTHING_TOKEN: 'test-token',
})

const { normalizePracticeResultQuestionNumbers } =
  await import('./practices.service')
type PracticeResultSnapshot =
  import('./practices.service').PracticeResultSnapshot

function resultSnapshot(): PracticeResultSnapshot {
  const questions = [
    { id: 'question-1', number: 1 },
    { id: 'question-11', number: 21 },
    { id: 'question-21', number: 41 },
    { id: 'question-31', number: 61 },
  ].map((question) => ({
    ...question,
    prompt: '',
    groupTitle: 'Questions',
    questionType: 'form_completion',
    studentAnswer: '',
    correctAnswer: 'answer',
    isCorrect: false,
    pointsAwarded: 0,
    pointsPossible: 1,
    explanation: null,
    evidenceQuote: null,
  }))

  return {
    version: 2,
    practice: {
      id: 'practice-1',
      title: 'Listening practice',
      skill: 'listening',
      readingModule: 'academic',
    },
    attempt: {
      id: 'attempt-1',
      status: 'submitted',
      startedAt: Date.parse('2026-07-20T00:00:00.000Z'),
      expiresAt: null,
      submittedAt: Date.parse('2026-07-20T00:30:00.000Z'),
      durationSeconds: 1800,
    },
    summary: {
      correctAnswers: 0,
      totalQuestions: 4,
      rawScore: 0,
      maxScore: 4,
      percentage: 0,
      estimatedBand: null,
      bandEligible: false,
    },
    sections: [
      { id: 'part-1', title: 'Part 1', questions: questions.slice(0, 1) },
      { id: 'part-2', title: 'Part 2', questions: questions.slice(1, 2) },
      { id: 'part-3', title: 'Part 3', questions: questions.slice(2, 3) },
      { id: 'part-4', title: 'Part 4', questions: questions.slice(3, 4) },
    ],
  }
}

describe('practice result question numbering', () => {
  test('repairs snapshots that added group starts to global question numbers', () => {
    const normalized = normalizePracticeResultQuestionNumbers(
      resultSnapshot(),
      [1, 11, 21, 31].map((number) => ({
        id: `question-${number}`,
        number,
      })),
    )

    expect(
      normalized.sections.flatMap((section) =>
        section.questions.map((question) => question.number),
      ),
    ).toEqual([1, 11, 21, 31])
    expect(normalized.questionNumbering).toBe('global')
  })

  test('does not rewrite snapshots already using global numbering', () => {
    const snapshot = {
      ...resultSnapshot(),
      questionNumbering: 'global' as const,
    }

    expect(normalizePracticeResultQuestionNumbers(snapshot, [])).toBe(snapshot)
  })
})
