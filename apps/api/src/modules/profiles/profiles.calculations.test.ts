import { describe, expect, test } from 'bun:test'

import {
  buildStudentProfileData,
  buildTeacherProfileData,
  type ProfileAttemptRow,
} from './profiles.calculations'

function attempt(
  overrides: Partial<ProfileAttemptRow> & Pick<ProfileAttemptRow, 'id'>,
): ProfileAttemptRow {
  const percentage = Number(overrides.id.replace(/\D/g, '')) || 50
  const { id, ...rest } = overrides
  return {
    id,
    userId: 'student-1',
    practiceId: 'practice-1',
    practiceTitle: 'Reading set',
    skill: 'reading',
    status: 'submitted',
    startedAt: new Date('2026-01-01T00:00:00Z'),
    submittedAt: new Date('2026-01-01T00:30:00Z'),
    durationSeconds: 1800,
    resultSnapshot: {
      version: 2,
      practice: {
        id: overrides.practiceId ?? 'practice-1',
        title: 'Snapshot title',
        skill: overrides.skill ?? 'reading',
      },
      attempt: {
        id,
        status: 'submitted',
        submittedAt: Date.parse('2026-01-01T00:30:00Z'),
        durationSeconds: 1800,
      },
      summary: {
        rawScore: percentage,
        maxScore: 100,
        percentage,
        estimatedBand: percentage >= 70 ? 7 : null,
      },
    },
    ...rest,
  }
}

describe('profile calculations', () => {
  test('student summary uses the latest terminal result per practice', () => {
    const data = buildStudentProfileData([
      attempt({ id: 'a80' }),
      attempt({ id: 'a40', startedAt: new Date('2025-12-01') }),
      attempt({ id: 'active', status: 'in_progress', resultSnapshot: null }),
      attempt({ id: 'legacy', practiceId: 'practice-2', resultSnapshot: null }),
    ])

    expect(data.summary.totalAttempts).toBe(4)
    expect(data.summary.activeAttempts).toBe(1)
    expect(data.summary.completedPractices).toBe(2)
    expect(data.summary.averageAccuracy).toBe(80)
    expect(data.summary.bestEstimatedBand).toBe(7)
    expect(data.summary.legacyUngradedAttempts).toBe(1)
  })

  test('teacher performance uses each student latest result per practice', () => {
    const data = buildTeacherProfileData(
      [
        {
          id: 'practice-1',
          title: 'Owned',
          skill: 'reading',
          status: 'published',
          createdAt: new Date('2026-01-01'),
        },
      ],
      [
        attempt({ id: 'a90', userId: 'student-1' }),
        attempt({
          id: 'a30',
          userId: 'student-1',
          startedAt: new Date('2025-12-01'),
        }),
        attempt({ id: 'a70', userId: 'student-2' }),
      ],
    )

    expect(data.summary.averageAccuracy).toBe(80)
    expect(data.summary.studentsReached).toBe(2)
    expect(data.recentPractices[0]?.attemptCount).toBe(3)
  })
})
