import { useEffect } from 'react'
import { toast } from 'sonner'

import { usePracticesQuery } from '@/hooks/use-practices'
import { useManagePracticesSearch } from '@/hooks/use-route-search'
import { getApiErrorMessage } from '@/lib/api-error'
import { usePracticeFiltersStore } from '@/stores/practice-filters-store'

export function usePracticeFilters() {
  const { search, updateSearch } = useManagePracticesSearch()
  const query = usePracticeFiltersStore((state) => state.query)
  const skill = usePracticeFiltersStore((state) => state.skill)
  const status = usePracticeFiltersStore((state) => state.status)
  const difficulty = usePracticeFiltersStore((state) => state.difficulty)
  const replace = usePracticeFiltersStore((state) => state.replace)
  const setQuery = usePracticeFiltersStore((state) => state.setQuery)
  const setSkill = usePracticeFiltersStore((state) => state.setSkill)
  const setStatus = usePracticeFiltersStore((state) => state.setStatus)
  const setDifficulty = usePracticeFiltersStore(
    (state) => state.setDifficulty,
  )

  useEffect(() => {
    replace({
      query: search.q,
      skill: search.skill,
      status: search.status,
      difficulty: search.difficulty,
    })
  }, [replace, search.difficulty, search.q, search.skill, search.status])

  useEffect(() => {
    if (query === search.q) return

    const timeoutId = window.setTimeout(() => {
      updateSearch({ q: query, page: 1 })
    }, 300)

    return () => window.clearTimeout(timeoutId)
  }, [query, search.q, updateSearch])

  function updateFilter(
    next: Partial<Pick<typeof search, 'skill' | 'status' | 'difficulty'>>,
  ) {
    updateSearch({ ...next, page: 1 })
  }

  return {
    query,
    skill,
    status,
    difficulty,
    setQuery,
    setSkill: (skill: typeof search.skill) => {
      setSkill(skill)
      updateFilter({ skill })
    },
    setStatus: (status: typeof search.status) => {
      setStatus(status)
      updateFilter({ status })
    },
    setDifficulty: (difficulty: typeof search.difficulty) => {
      setDifficulty(difficulty)
      updateFilter({ difficulty })
    },
  }
}

export function useManagePractices() {
  const { search, updateSearch } = useManagePracticesSearch()
  const practicesQuery = usePracticesQuery(search)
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
    if (!practicesQuery.error) return

    toast.error(getApiErrorMessage(practicesQuery.error), {
      id: 'practices-load-error',
    })
  }, [practicesQuery.error])

  return {
    practices: response.data,
    error: practicesQuery.error,
    isLoading: practicesQuery.isPending,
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
