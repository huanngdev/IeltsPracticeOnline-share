import { describe, expect, test } from 'bun:test'

import {
  buildManagedPracticesPage,
  buildStudentPracticesPage,
  type PracticeListItem,
} from './practices-list'

function practice(overrides: Partial<PracticeListItem> = {}): PracticeListItem {
  return {
    id: 'practice-1',
    title: 'Academic Reading One',
    description: 'Reading practice',
    skill: 'reading',
    readingModule: 'academic',
    status: 'published',
    difficulty: 'medium',
    isFree: true,
    priceVnd: 0,
    timerSeconds: 3600,
    publishedAt: Date.parse('2026-01-01T00:00:00.000Z'),
    questions: 40,
    sections: 3,
    attempts: 0,
    updatedAt: Date.parse('2026-01-01T00:00:00.000Z'),
    reviewCompleteness: 100,
    missingItems: [],
    ...overrides,
  }
}

describe('practice list builders', () => {
  test('reuses shared search and facets for managed practices', () => {
    const result = buildManagedPracticesPage(
      [
        practice(),
        practice({
          id: 'practice-2',
          title: 'Listening Basics',
          skill: 'listening',
          difficulty: 'easy',
        }),
      ],
      {
        page: 1,
        pageSize: 6,
        q: 'academic',
        skill: 'reading',
        status: 'published',
        difficulty: 'medium',
      },
    )

    expect(result.data.map((item) => item.id)).toEqual(['practice-1'])
    expect(result.pagination.total).toBe(1)
  })

  test('uses the latest attempt when enriching student practices', () => {
    const result = buildStudentPracticesPage(
      [practice()],
      [
        {
          id: 'attempt-new',
          practiceId: 'practice-1',
          status: 'submitted',
          rawScore: 32,
          bandScore: '7.0',
          updatedAt: new Date('2026-02-02T00:00:00.000Z'),
        },
        {
          id: 'attempt-old',
          practiceId: 'practice-1',
          status: 'in_progress',
          rawScore: null,
          bandScore: null,
          updatedAt: new Date('2026-02-01T00:00:00.000Z'),
        },
      ],
      {
        page: 1,
        pageSize: 6,
        q: '',
        skill: 'all',
        attemptStatus: 'completed',
        difficulty: 'all',
      },
    )

    expect(result.data[0]).toMatchObject({
      attemptStatus: 'completed',
      latestAttemptId: 'attempt-new',
      rawScore: 32,
      bandScore: '7.0',
    })
  })

  test('excludes unpublished practices from the student list', () => {
    const result = buildStudentPracticesPage(
      [
        practice(),
        practice({ id: 'practice-2', status: 'draft' }),
        practice({ id: 'practice-3', status: 'archived' }),
      ],
      [],
      {
        page: 1,
        pageSize: 6,
        q: '',
        skill: 'all',
        attemptStatus: 'all',
        difficulty: 'all',
      },
    )

    expect(result.data.map((item) => item.id)).toEqual(['practice-1'])
  })

  test('lets teachers filter archived practices', () => {
    const result = buildManagedPracticesPage(
      [practice(), practice({ id: 'practice-2', status: 'archived' })],
      {
        page: 1,
        pageSize: 6,
        q: '',
        skill: 'all',
        status: 'archived',
        difficulty: 'all',
      },
    )

    expect(result.data.map((item) => item.id)).toEqual(['practice-2'])
  })
})
