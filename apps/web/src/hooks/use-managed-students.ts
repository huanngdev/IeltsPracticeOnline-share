import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import {
  getManagedStudents,
  setStudentPracticeAccess,
  type StudentsResponse,
} from '@/components/dashboard/students-actions'
import { useManageStudentsSearch } from '@/hooks/use-route-search'
import { getApiErrorMessage } from '@/lib/api-error'

const emptyStudentsResponse = {
  data: [],
  pagination: {
    page: 1,
    pageSize: 10,
    total: 0,
    totalPages: 1,
    hasPreviousPage: false,
    hasNextPage: false,
  },
}

export function useManagedStudents() {
  const queryClient = useQueryClient()
  const { search, updateSearch } = useManageStudentsSearch()
  const [searchInput, setSearchInput] = useState(search.q)
  const studentsQuery = useQuery({
    queryKey: ['students', search],
    queryFn: () => getManagedStudents(search),
    placeholderData: (previousData) => previousData,
  })
  const students = studentsQuery.data ?? emptyStudentsResponse
  const accessMutation = useMutation({
    mutationFn: setStudentPracticeAccess,
    onSuccess: (updatedStudent) => {
      queryClient.setQueriesData<StudentsResponse>(
        { queryKey: ['students'] },
        (previous) =>
          previous
            ? {
                ...previous,
                data: previous.data.map((student) =>
                  student.id === updatedStudent.id
                    ? {
                        ...student,
                        canAccessPractices: updatedStudent.canAccessPractices,
                        updatedAt: updatedStudent.updatedAt,
                      }
                    : student,
                ),
              }
            : previous,
      )
      toast.success(
        updatedStudent.canAccessPractices
          ? 'Practice access enabled.'
          : 'Practice access disabled.',
      )
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error))
    },
  })

  useEffect(() => {
    if (searchInput === search.q) return

    const timeoutId = window.setTimeout(() => {
      updateSearch({ q: searchInput, page: 1 })
    }, 300)

    return () => window.clearTimeout(timeoutId)
  }, [search.q, searchInput, updateSearch])

  return {
    error: studentsQuery.error,
    tableModel: {
      data: students.data,
      pagination: students.pagination,
      search: searchInput,
      isLoading: studentsQuery.isPending,
      isRefreshing: studentsQuery.isRefetching,
      pendingStudentId: accessMutation.isPending
        ? accessMutation.variables.studentId
        : null,
      onSearchChange: setSearchInput,
      onRefresh: () => void studentsQuery.refetch(),
      onPageChange: (page: number) => updateSearch({ page }),
      onPageSizeChange: (pageSize: number) =>
        updateSearch({ page: 1, pageSize }),
      onPracticeAccessChange: (
        studentId: string,
        canAccessPractices: boolean,
      ) => accessMutation.mutate({ studentId, canAccessPractices }),
    },
  }
}
