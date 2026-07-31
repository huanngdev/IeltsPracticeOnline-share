import { useQuery } from '@tanstack/react-query'

import { getPracticeAccess } from '@/components/dashboard/student-practices/student-practices-actions'

export const practiceAccessQueryKey = ['student-practice-access'] as const

export function usePracticeAccessQuery() {
  return useQuery({
    queryKey: practiceAccessQueryKey,
    queryFn: getPracticeAccess,
  })
}
