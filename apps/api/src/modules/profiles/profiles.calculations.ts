export type ProfileSnapshot = {
  version: 2
  practice: { id: string; title: string; skill: 'reading' | 'listening' }
  attempt: {
    id: string
    status: 'submitted' | 'expired'
    submittedAt: number
    durationSeconds: number
  }
  summary: {
    rawScore: number
    maxScore: number
    percentage: number
    estimatedBand: number | null
  }
}

export type ProfileAttemptRow = {
  id: string
  userId: string
  practiceId: string
  practiceTitle: string
  skill: 'reading' | 'listening'
  status: 'in_progress' | 'submitted' | 'expired'
  startedAt: Date
  submittedAt: Date | null
  durationSeconds: number | null
  resultSnapshot: unknown
}

export function isProfileSnapshot(value: unknown): value is ProfileSnapshot {
  if (!value || typeof value !== 'object') return false
  const snapshot = value as Partial<ProfileSnapshot>
  return (
    snapshot.version === 2 &&
    typeof snapshot.summary?.percentage === 'number' &&
    typeof snapshot.summary.rawScore === 'number' &&
    typeof snapshot.summary.maxScore === 'number' &&
    typeof snapshot.practice?.id === 'string' &&
    typeof snapshot.attempt?.submittedAt === 'number'
  )
}

function average(values: number[]) {
  if (!values.length) return null
  return (
    Math.round(
      (values.reduce((sum, value) => sum + value, 0) / values.length) * 10,
    ) / 10
  )
}

function latestBy<T>(rows: T[], key: (row: T) => string) {
  const latest = new Map<string, T>()
  for (const row of rows) if (!latest.has(key(row))) latest.set(key(row), row)
  return [...latest.values()]
}

export function buildStudentProfileData(rows: ProfileAttemptRow[]) {
  const terminal = rows.filter((row) => row.status !== 'in_progress')
  const latestPerPractice = latestBy(terminal, (row) => row.practiceId)
  const gradedLatest = latestPerPractice.filter((row) =>
    isProfileSnapshot(row.resultSnapshot),
  )
  const allGradedTerminal = terminal.filter((row) =>
    isProfileSnapshot(row.resultSnapshot),
  )
  const recentResults = terminal.slice(0, 10).map((row) => {
    const snapshot = isProfileSnapshot(row.resultSnapshot)
      ? row.resultSnapshot
      : null
    return {
      attemptId: row.id,
      practiceId: row.practiceId,
      title: snapshot?.practice.title ?? row.practiceTitle,
      skill: snapshot?.practice.skill ?? row.skill,
      status: row.status as 'submitted' | 'expired',
      score: snapshot?.summary.rawScore ?? null,
      maxScore: snapshot?.summary.maxScore ?? null,
      accuracy: snapshot?.summary.percentage ?? null,
      band: snapshot?.summary.estimatedBand ?? null,
      durationSeconds:
        row.durationSeconds ?? snapshot?.attempt.durationSeconds ?? null,
      completedAt:
        row.submittedAt?.getTime() ??
        snapshot?.attempt.submittedAt ??
        row.startedAt.getTime(),
      graded: snapshot !== null,
    }
  })
  const skills = (['reading', 'listening'] as const).flatMap((skill) => {
    const values = gradedLatest
      .filter(
        (row) =>
          (row.resultSnapshot as ProfileSnapshot).practice.skill === skill,
      )
      .map((row) => (row.resultSnapshot as ProfileSnapshot).summary.percentage)
    return values.length
      ? [{ skill, accuracy: average(values), practices: values.length }]
      : []
  })

  return {
    kind: 'student' as const,
    summary: {
      completedPractices: new Set(terminal.map((row) => row.practiceId)).size,
      totalAttempts: rows.length,
      activeAttempts: rows.filter((row) => row.status === 'in_progress').length,
      totalDurationSeconds: terminal.reduce(
        (sum, row) =>
          sum +
          (row.durationSeconds ??
            (isProfileSnapshot(row.resultSnapshot)
              ? row.resultSnapshot.attempt.durationSeconds
              : 0)),
        0,
      ),
      averageAccuracy: average(
        gradedLatest.map(
          (row) => (row.resultSnapshot as ProfileSnapshot).summary.percentage,
        ),
      ),
      bestEstimatedBand: gradedLatest.reduce<number | null>((best, row) => {
        const band = (row.resultSnapshot as ProfileSnapshot).summary
          .estimatedBand
        return band === null ? best : Math.max(best ?? band, band)
      }, null),
      legacyUngradedAttempts: terminal.length - allGradedTerminal.length,
    },
    accuracyTrend: allGradedTerminal
      .slice(0, 12)
      .reverse()
      .map((row) => ({
        attemptId: row.id,
        completedAt: row.submittedAt?.getTime() ?? row.startedAt.getTime(),
        title: (row.resultSnapshot as ProfileSnapshot).practice.title,
        accuracy: (row.resultSnapshot as ProfileSnapshot).summary.percentage,
      })),
    skillPerformance: skills,
    recentResults,
  }
}

export function buildTeacherProfileData(
  practices: Array<{
    id: string
    title: string
    skill: 'reading' | 'listening'
    status: 'draft' | 'published' | 'archived'
    createdAt: Date
  }>,
  rows: ProfileAttemptRow[],
) {
  const terminal = rows.filter((row) => row.status !== 'in_progress')
  const latestPerformance = latestBy(
    terminal,
    (row) => `${row.practiceId}:${row.userId}`,
  ).filter((row) => isProfileSnapshot(row.resultSnapshot))
  const byMonth = new Map<
    string,
    { bucket: string; attempts: number; values: number[] }
  >()
  for (const row of rows) {
    const bucket = row.startedAt.toISOString().slice(0, 7)
    const item = byMonth.get(bucket) ?? { bucket, attempts: 0, values: [] }
    item.attempts += 1
    byMonth.set(bucket, item)
  }
  for (const row of latestPerformance) {
    const bucket = row.startedAt.toISOString().slice(0, 7)
    const item = byMonth.get(bucket) ?? { bucket, attempts: 0, values: [] }
    item.values.push((row.resultSnapshot as ProfileSnapshot).summary.percentage)
    byMonth.set(bucket, item)
  }
  const practiceStats = new Map<
    string,
    { students: Set<string>; attempts: number; values: number[] }
  >()
  for (const item of practices)
    practiceStats.set(item.id, { students: new Set(), attempts: 0, values: [] })
  for (const row of rows) {
    const stat = practiceStats.get(row.practiceId)
    if (!stat) continue
    stat.students.add(row.userId)
    stat.attempts += 1
  }
  for (const row of latestPerformance)
    practiceStats
      .get(row.practiceId)
      ?.values.push((row.resultSnapshot as ProfileSnapshot).summary.percentage)

  return {
    kind: 'teacher' as const,
    summary: {
      createdPractices: practices.length,
      publishedPractices: practices.filter(
        (item) => item.status === 'published',
      ).length,
      studentsReached: new Set(rows.map((row) => row.userId)).size,
      totalAttempts: rows.length,
      averageAccuracy: average(
        latestPerformance.map(
          (row) => (row.resultSnapshot as ProfileSnapshot).summary.percentage,
        ),
      ),
      legacyUngradedAttempts:
        terminal.length -
        terminal.filter((row) => isProfileSnapshot(row.resultSnapshot)).length,
    },
    trend: [...byMonth.values()]
      .sort((a, b) => a.bucket.localeCompare(b.bucket))
      .map((item) => ({
        bucket: item.bucket,
        attempts: item.attempts,
        averageAccuracy: average(item.values),
      })),
    recentPractices: practices.slice(0, 10).map((item) => {
      const stat = practiceStats.get(item.id)!
      return {
        ...item,
        createdAt: item.createdAt.getTime(),
        studentCount: stat.students.size,
        attemptCount: stat.attempts,
        averageAccuracy: average(stat.values),
      }
    }),
  }
}
