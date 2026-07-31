import { describe, expect, test } from 'bun:test'

import {
  getAnalyticsBucketKey,
  getAnalyticsRangeStart,
  getLatestTerminalAttempts,
  medianAnalyticsValues,
  type AnalyticsAttemptRow,
} from './practices.analytics-calculations'

function attempt(
  id: string,
  userId: string,
  status: AnalyticsAttemptRow['status'],
  startedAt: string,
): AnalyticsAttemptRow {
  return {
    id,
    userId,
    status,
    startedAt: new Date(startedAt),
    studentName: userId,
    studentEmail: `${userId}@example.com`,
    submittedAt: null,
    durationSeconds: null,
    resultSnapshot: null,
  }
}

describe('practice analytics calculations', () => {
  test('uses only the newest terminal attempt per student', () => {
    const rows = [
      attempt('active', 'student-1', 'in_progress', '2026-07-15T10:00:00Z'),
      attempt('latest', 'student-1', 'expired', '2026-07-14T10:00:00Z'),
      attempt('older', 'student-1', 'submitted', '2026-07-13T10:00:00Z'),
      attempt('other', 'student-2', 'submitted', '2026-07-12T10:00:00Z'),
    ]
    expect(getLatestTerminalAttempts(rows).map((row) => row.id)).toEqual([
      'latest',
      'other',
    ])
  })

  test('calculates even and odd medians without mutating input', () => {
    const values = [8, 6, 7]
    expect(medianAnalyticsValues(values)).toBe(7)
    expect(medianAnalyticsValues([8, 6, 7, 9])).toBe(7.5)
    expect(medianAnalyticsValues([])).toBeNull()
    expect(values).toEqual([8, 6, 7])
  })

  test('uses fixed-day boundaries and UTC buckets', () => {
    const now = new Date('2026-07-15T12:00:00Z')
    expect(getAnalyticsRangeStart('7d', now)?.toISOString()).toBe(
      '2026-07-08T12:00:00.000Z',
    )
    expect(getAnalyticsRangeStart('all', now)).toBeNull()
    expect(getAnalyticsBucketKey(new Date('2026-07-15T12:00:00Z'), '7d')).toBe(
      '2026-07-15',
    )
    expect(getAnalyticsBucketKey(new Date('2026-07-15T12:00:00Z'), '30d')).toBe(
      '2026-07-13',
    )
    expect(getAnalyticsBucketKey(new Date('2026-07-15T12:00:00Z'), 'all')).toBe(
      '2026-07',
    )
  })
})
