import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import {
  getStudentPractices,
  getStudentPracticeResult,
  getStudentPracticeWorkspace,
} from '@/components/dashboard/student-practices/student-practices-actions'
import { getApiErrorMessage } from '@/lib/api-error'
import { useStudentPracticesSearch } from '@/hooks/use-route-search'

export const studentPracticeQueryKeys = {
  all: ['student-practices'] as const,
  details: () => [...studentPracticeQueryKeys.all, 'detail'] as const,
  detail: (practiceId: string) =>
    [...studentPracticeQueryKeys.details(), practiceId] as const,
  results: () => [...studentPracticeQueryKeys.all, 'result'] as const,
  result: (attemptId: string) =>
    [...studentPracticeQueryKeys.results(), attemptId] as const,
  list: (query: ReturnType<typeof useStudentPracticesSearch>['search']) =>
    [...studentPracticeQueryKeys.all, 'list', query] as const,
}

export function useStudentPracticeResultQuery(attemptId: string) {
  return useQuery({
    queryKey: studentPracticeQueryKeys.result(attemptId),
    queryFn: () => getStudentPracticeResult(attemptId),
    enabled: attemptId.length > 0,
  })
}

export function useStudentPracticeQuery(practiceId: string, enabled = true) {
  return useQuery({
    queryKey: studentPracticeQueryKeys.detail(practiceId),
    queryFn: () => getStudentPracticeWorkspace(practiceId),
    enabled: enabled && practiceId.length > 0,
  })
}

export function useStudentPractices() {
  const { search, updateSearch } = useStudentPracticesSearch()
  const [query, setQuery] = useState(search.q)
  const practicesQuery = useQuery({
    queryKey: studentPracticeQueryKeys.list(search),
    queryFn: () => getStudentPractices(search),
  })
  const response = practicesQuery.data ?? {
    data: [],
    pagination: {
      page: search.page,
      pageSize: search.pageSize,
      total: 0,
      totalPages: 1,
      hasPreviousPage: false,
      hasNextPage: false,
    },
  }

  useEffect(() => {
    if (query === search.q) return
    const timeoutId = window.setTimeout(
      () => updateSearch({ q: query, page: 1 }),
      300,
    )
    return () => window.clearTimeout(timeoutId)
  }, [query, search.q, updateSearch])

  useEffect(() => {
    if (!practicesQuery.error) return
    toast.error(getApiErrorMessage(practicesQuery.error), {
      id: 'student-practices-load-error',
    })
  }, [practicesQuery.error])

  return {
    practices: response.data,
    query,
    search,
    setQuery,
    updateFilter: (
      values: Partial<
        Pick<typeof search, 'skill' | 'attemptStatus' | 'difficulty'>
      >,
    ) => updateSearch({ ...values, page: 1 }),
    isLoading: practicesQuery.isPending,
    isRefreshing: practicesQuery.isRefetching,
    refresh: practicesQuery.refetch,
    paginationModel: {
      pagination: response.pagination,
      itemLabel: 'practices',
      isLoading: practicesQuery.isFetching,
      pageSizeOptions: [6, 12, 24, 48],
      showTopBorder: false,
      onPageChange: (page: number) => updateSearch({ page }),
      onPageSizeChange: (pageSize: number) =>
        updateSearch({ page: 1, pageSize }),
    },
  }
}
