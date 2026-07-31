import type { PracticeAnalyticsRange } from './practices.schema'

export type AnalyticsAttemptRow = {
  id: string
  userId: string
  studentName: string
  studentEmail: string
  status: 'in_progress' | 'submitted' | 'expired'
  startedAt: Date
  submittedAt: Date | null
  durationSeconds: number | null
  resultSnapshot: unknown
}

export function getAnalyticsRangeStart(
  range: PracticeAnalyticsRange,
  now = new Date(),
) {
  if (range === 'all') return null
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000)
}

export function getLatestTerminalAttempts(rows: AnalyticsAttemptRow[]) {
  const latestByStudent = new Map<string, AnalyticsAttemptRow>()
  for (const row of rows) {
    if (
      (row.status === 'submitted' || row.status === 'expired') &&
      !latestByStudent.has(row.userId)
    ) {
      latestByStudent.set(row.userId, row)
    }
  }
  return Array.from(latestByStudent.values())
}

export function averageAnalyticsValues(values: number[]) {
  if (values.length === 0) return null
  return (
    Math.round(
      (values.reduce((sum, value) => sum + value, 0) / values.length) * 10,
    ) / 10
  )
}

export function medianAnalyticsValues(values: number[]) {
  if (values.length === 0) return null
  const sorted = [...values].sort((left, right) => left - right)
  const middle = Math.floor(sorted.length / 2)
  const value =
    sorted.length % 2 === 0
      ? ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2
      : (sorted[middle] ?? 0)
  return Math.round(value * 10) / 10
}

export function getAnalyticsBucketKey(
  date: Date,
  range: PracticeAnalyticsRange,
) {
  const value = new Date(date)
  value.setUTCHours(0, 0, 0, 0)
  if (range === 'all') {
    value.setUTCDate(1)
    return value.toISOString().slice(0, 7)
  }
  if (range !== '7d') {
    const day = value.getUTCDay()
    value.setUTCDate(value.getUTCDate() - ((day + 6) % 7))
  }
  return value.toISOString().slice(0, 10)
}
