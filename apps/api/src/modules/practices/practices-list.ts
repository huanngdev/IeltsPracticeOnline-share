import type { PracticesQuery, StudentPracticesQuery } from './practices.schema'

export type PracticeListItem = {
  id: string
  title: string
  description: string
  skill: 'reading' | 'listening'
  readingModule: 'academic' | 'general_training'
  status: 'draft' | 'published' | 'archived'
  difficulty: 'easy' | 'medium' | 'hard'
  isFree: boolean
  priceVnd: number
  timerSeconds: number | null
  publishedAt: number | null
  questions: number
  sections: number
  attempts: number
  updatedAt: number
  reviewCompleteness: number
  missingItems: string[]
}

export type StudentPracticeAttemptListItem = {
  id: string
  practiceId: string
  status: 'in_progress' | 'submitted' | 'expired'
  rawScore: number | null
  bandScore: string | null
  updatedAt: Date
}

function matchesSharedFilters(
  item: PracticeListItem,
  query: Pick<PracticesQuery, 'q' | 'skill' | 'difficulty'>,
) {
  const normalizedQuery = query.q.toLowerCase()
  const matchesQuery =
    !normalizedQuery ||
    item.title.toLowerCase().includes(normalizedQuery) ||
    item.description.toLowerCase().includes(normalizedQuery)

  return (
    matchesQuery &&
    (query.skill === 'all' || item.skill === query.skill) &&
    (query.difficulty === 'all' || item.difficulty === query.difficulty)
  )
}

function paginate<T>(items: T[], page: number, pageSize: number) {
  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const offset = (page - 1) * pageSize

  return {
    data: items.slice(offset, offset + pageSize),
    pagination: {
      page,
      pageSize,
      total,
      totalPages,
      hasPreviousPage: page > 1,
      hasNextPage: page < totalPages,
    },
  }
}

export function buildManagedPracticesPage(
  practices: PracticeListItem[],
  query: PracticesQuery,
) {
  const filteredPractices = practices.filter(
    (item) =>
      matchesSharedFilters(item, query) &&
      (query.status === 'all' || item.status === query.status),
  )

  return paginate(filteredPractices, query.page, query.pageSize)
}

export function buildStudentPracticesPage(
  practices: PracticeListItem[],
  attempts: StudentPracticeAttemptListItem[],
  query: StudentPracticesQuery,
) {
  const latestAttemptByPractice = new Map<
    string,
    StudentPracticeAttemptListItem
  >()

  for (const attempt of attempts) {
    const current = latestAttemptByPractice.get(attempt.practiceId)
    if (!current || attempt.updatedAt > current.updatedAt) {
      latestAttemptByPractice.set(attempt.practiceId, attempt)
    }
  }

  const filteredPractices = practices
    .filter((item) => item.status === 'published')
    .map((item) => {
      const attempt = latestAttemptByPractice.get(item.id)
      const attemptStatus = !attempt
        ? ('not_started' as const)
        : attempt.status === 'in_progress'
          ? ('in_progress' as const)
          : ('completed' as const)

      return {
        ...item,
        attemptStatus,
        latestAttemptId: attempt?.id ?? null,
        rawScore: attempt?.rawScore ?? null,
        bandScore: attempt?.bandScore ?? null,
        lastAttemptAt: attempt?.updatedAt.getTime() ?? null,
      }
    })
    .filter(
      (item) =>
        matchesSharedFilters(item, query) &&
        (query.attemptStatus === 'all' ||
          item.attemptStatus === query.attemptStatus),
    )

  return paginate(filteredPractices, query.page, query.pageSize)
}
