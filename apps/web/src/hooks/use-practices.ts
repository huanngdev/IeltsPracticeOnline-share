import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  createPractice,
  getPractice,
  getPractices,
  type PracticesQuery,
  type PracticesResponse,
} from '@/components/dashboard/manage-practices/practices-actions'

export const practiceQueryKeys = {
  all: ['practices'] as const,
  lists: () => [...practiceQueryKeys.all, 'list'] as const,
  list: (query: PracticesQuery) =>
    [...practiceQueryKeys.lists(), query] as const,
  detail: (practiceId: string) =>
    [...practiceQueryKeys.all, 'detail', practiceId] as const,
  readingQuestions: (practiceId: string) =>
    [...practiceQueryKeys.detail(practiceId), 'reading-questions'] as const,
  readingPdfSource: (practiceId: string) =>
    [...practiceQueryKeys.detail(practiceId), 'reading-pdf-source'] as const,
  listeningContent: (practiceId: string) =>
    [...practiceQueryKeys.detail(practiceId), 'listening-content'] as const,
}

export function usePracticesQuery(query: PracticesQuery) {
  return useQuery({
    queryKey: practiceQueryKeys.list(query),
    queryFn: () => getPractices(query),
    placeholderData: (previousData) => previousData,
  })
}

export function useRefreshPractices(query: PracticesQuery) {
  const practicesQuery = usePracticesQuery(query)

  return {
    isRefreshing: practicesQuery.isRefetching,
    refresh: practicesQuery.refetch,
  }
}

export function usePracticeQuery(practiceId: string) {
  const queryClient = useQueryClient()

  return useQuery({
    queryKey: practiceQueryKeys.detail(practiceId),
    queryFn: () => getPractice(practiceId),
    initialData: () => {
      const listQueries = queryClient.getQueriesData<PracticesResponse>({
        queryKey: practiceQueryKeys.lists(),
      })

      return listQueries
        .flatMap(([, response]) => response?.data ?? [])
        .find((practice) => practice.id === practiceId)
    },
  })
}

export function useCreatePracticeMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createPractice,
    onSuccess: (createdPractice) => {
      queryClient.setQueryData(
        practiceQueryKeys.detail(createdPractice.id),
        createdPractice,
      )
      void queryClient.invalidateQueries({
        queryKey: practiceQueryKeys.lists(),
      })
    },
  })
}
