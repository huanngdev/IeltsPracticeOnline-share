import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

import {
  managePracticesSearchSchema,
  manageStudentsSearchSchema,
  practiceDetailSearchSchema,
  studentPracticesSearchSchema,
  type ManagePracticesSearch,
  type ManageStudentsSearch,
  type PracticeDetailSearch,
  type StudentPracticesSearch,
} from '@/routes/search-params'

type SearchValue = string | number | null

function setValues(
  current: URLSearchParams,
  values: Record<string, SearchValue>,
) {
  const next = new URLSearchParams(current)

  for (const [key, value] of Object.entries(values)) {
    if (value === null || value === '') next.delete(key)
    else next.set(key, String(value))
  }

  return next
}

export function usePracticeDetailSearch() {
  const [searchParams, setSearchParams] = useSearchParams()
  const search = useMemo(
    () =>
      practiceDetailSearchSchema.parse({
        ...Object.fromEntries(searchParams),
        attemptId: searchParams.get('attemptId'),
      }),
    [searchParams],
  )
  const updateSearch = useCallback(
    (
      values: Partial<PracticeDetailSearch>,
      options: { replace?: boolean } = { replace: true },
    ) => {
      setSearchParams(
        (current) => setValues(current, values as Record<string, SearchValue>),
        options,
      )
    },
    [setSearchParams],
  )

  return { search, updateSearch }
}

export function useManageStudentsSearch() {
  const [searchParams, setSearchParams] = useSearchParams()
  const search = useMemo(
    () => manageStudentsSearchSchema.parse(Object.fromEntries(searchParams)),
    [searchParams],
  )
  const updateSearch = useCallback(
    (values: Partial<ManageStudentsSearch>) => {
      setSearchParams(
        (current) => setValues(current, values as Record<string, SearchValue>),
        { replace: true },
      )
    },
    [setSearchParams],
  )

  return { search, updateSearch }
}

export function useManagePracticesSearch() {
  const [searchParams, setSearchParams] = useSearchParams()
  const search = useMemo(
    () => managePracticesSearchSchema.parse(Object.fromEntries(searchParams)),
    [searchParams],
  )
  const updateSearch = useCallback(
    (values: Partial<ManagePracticesSearch>) => {
      setSearchParams(
        (current) => setValues(current, values as Record<string, SearchValue>),
        { replace: true },
      )
    },
    [setSearchParams],
  )

  return { search, updateSearch }
}

export function useStudentPracticesSearch() {
  const [searchParams, setSearchParams] = useSearchParams()
  const search = useMemo(
    () => studentPracticesSearchSchema.parse(Object.fromEntries(searchParams)),
    [searchParams],
  )
  const updateSearch = useCallback(
    (values: Partial<StudentPracticesSearch>) => {
      setSearchParams(
        (current) => setValues(current, values as Record<string, SearchValue>),
        { replace: true },
      )
    },
    [setSearchParams],
  )

  return { search, updateSearch }
}
