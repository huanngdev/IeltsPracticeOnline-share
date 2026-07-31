import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import {
  getPracticeAnalytics,
  getPracticeAnalyticsAttempt,
  getPracticeAnalyticsAttempts,
  type AnalyticsRange,
} from '@/components/dashboard/practice-detail/practice-analytics-actions'
import { getApiErrorMessage } from '@/lib/api-error'
import { usePracticeDetailSearch } from '@/hooks/use-route-search'

export const practiceAnalyticsQueryKeys = {
  all: (practiceId: string) => ['practice-analytics', practiceId] as const,
  summary: (practiceId: string, range: AnalyticsRange) =>
    [...practiceAnalyticsQueryKeys.all(practiceId), 'summary', range] as const,
  attempts: (
    practiceId: string,
    query: { page: number; pageSize: number; q: string; range: AnalyticsRange },
  ) =>
    [...practiceAnalyticsQueryKeys.all(practiceId), 'attempts', query] as const,
  attempt: (practiceId: string, attemptId: string) =>
    [
      ...practiceAnalyticsQueryKeys.all(practiceId),
      'attempt',
      attemptId,
    ] as const,
}

export function usePracticeAnalytics(practiceId: string) {
  const queryClient = useQueryClient()
  const { search, updateSearch } = usePracticeDetailSearch()
  const [debouncedQuery, setDebouncedQuery] = useState(search.q.trim())
  const range = search.range
  const page = search.page
  const selectedAttemptId = search.attemptId
  const pageSize = 10

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedQuery(search.q.trim())
    }, 300)
    return () => window.clearTimeout(timeout)
  }, [search.q])

  const summaryQuery = useQuery({
    queryKey: practiceAnalyticsQueryKeys.summary(practiceId, range),
    queryFn: () => getPracticeAnalytics(practiceId, range),
    enabled: practiceId.length > 0,
  })
  const attemptsQueryInput = { page, pageSize, q: debouncedQuery, range }
  const attemptsQuery = useQuery({
    queryKey: practiceAnalyticsQueryKeys.attempts(
      practiceId,
      attemptsQueryInput,
    ),
    queryFn: () => getPracticeAnalyticsAttempts(practiceId, attemptsQueryInput),
    enabled: practiceId.length > 0,
    placeholderData: (previousData) => previousData,
  })
  const attemptQuery = useQuery({
    queryKey: practiceAnalyticsQueryKeys.attempt(
      practiceId,
      selectedAttemptId ?? '',
    ),
    queryFn: () =>
      getPracticeAnalyticsAttempt(practiceId, selectedAttemptId ?? ''),
    enabled: selectedAttemptId !== null,
  })

  useEffect(() => {
    const error =
      summaryQuery.error ?? attemptsQuery.error ?? attemptQuery.error
    if (error)
      toast.error(getApiErrorMessage(error), { id: 'practice-analytics-error' })
  }, [attemptQuery.error, attemptsQuery.error, summaryQuery.error])

  function changeRange(nextRange: AnalyticsRange) {
    updateSearch({ range: nextRange, page: 1 }, { replace: true })
  }

  async function refresh() {
    await queryClient.invalidateQueries({
      queryKey: practiceAnalyticsQueryKeys.all(practiceId),
    })
  }

  return {
    range,
    changeRange,
    query: search.q,
    setQuery: (query: string) =>
      updateSearch({ q: query, page: 1 }, { replace: true }),
    page,
    setPage: (nextPage: number) =>
      updateSearch({ page: nextPage }, { replace: true }),
    selectedAttemptId,
    setSelectedAttemptId: (attemptId: string | null) =>
      updateSearch({ attemptId }, { replace: attemptId === null }),
    summaryQuery,
    attemptsQuery,
    attemptQuery,
    refresh,
  }
}
