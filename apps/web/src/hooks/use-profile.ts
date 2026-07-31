import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  getCurrentProfile,
  getStudentProfile,
  updateCurrentProfile,
} from '@/components/dashboard/profile/profile-actions'
import { useAuthStore } from '@/stores/auth-store'

export const profileQueryKeys = {
  current: ['profile', 'current'] as const,
  student: (studentId: string) => ['profile', 'student', studentId] as const,
}

export function useProfileQuery(studentId?: string, enabled = true) {
  return useQuery({
    queryKey: studentId
      ? profileQueryKeys.student(studentId)
      : profileQueryKeys.current,
    queryFn: () =>
      studentId ? getStudentProfile(studentId) : getCurrentProfile(),
    enabled,
  })
}

export function useUpdateProfile() {
  const queryClient = useQueryClient()
  const setUser = useAuthStore((state) => state.setUser)
  return useMutation({
    mutationFn: updateCurrentProfile,
    onSuccess: (profile) => {
      queryClient.setQueryData(profileQueryKeys.current, profile)
      queryClient.setQueryData(['auth', 'current-user'], profile.identity)
      setUser(profile.identity)
      void queryClient.invalidateQueries({ queryKey: ['profile'] })
      void queryClient.invalidateQueries({ queryKey: ['auth', 'current-user'] })
    },
  })
}
