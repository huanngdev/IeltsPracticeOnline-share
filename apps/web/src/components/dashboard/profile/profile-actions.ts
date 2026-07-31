import { api } from '@/lib/http'

export type ProfileIdentity = {
  id: string
  name: string
  email: string
  image: string | null
  role: 'student' | 'teacher' | 'admin'
  emailVerified: boolean
  joinedAt: number
  updatedAt: number
}

type StudentProfile = {
  kind: 'student'
  identity: ProfileIdentity
  summary: {
    completedPractices: number
    totalAttempts: number
    activeAttempts: number
    totalDurationSeconds: number
    averageAccuracy: number | null
    bestEstimatedBand: number | null
    legacyUngradedAttempts: number
  }
  accuracyTrend: Array<{
    attemptId: string
    completedAt: number
    title: string
    accuracy: number
  }>
  skillPerformance: Array<{
    skill: 'reading' | 'listening'
    accuracy: number | null
    practices: number
  }>
  recentResults: Array<{
    attemptId: string
    practiceId: string
    title: string
    skill: 'reading' | 'listening'
    status: 'submitted' | 'expired'
    score: number | null
    maxScore: number | null
    accuracy: number | null
    band: number | null
    durationSeconds: number | null
    completedAt: number
    graded: boolean
  }>
}

type TeacherProfile = {
  kind: 'teacher'
  identity: ProfileIdentity
  summary: {
    createdPractices: number
    publishedPractices: number
    studentsReached: number
    totalAttempts: number
    averageAccuracy: number | null
    legacyUngradedAttempts: number
  }
  trend: Array<{
    bucket: string
    attempts: number
    averageAccuracy: number | null
  }>
  recentPractices: Array<{
    id: string
    title: string
    skill: 'reading' | 'listening'
    status: 'draft' | 'published' | 'archived'
    createdAt: number
    studentCount: number
    attemptCount: number
    averageAccuracy: number | null
  }>
}

export type ProfileResponse = StudentProfile | TeacherProfile

export async function getCurrentProfile() {
  return (await api.get<ProfileResponse>('/api/profile')).data
}

export async function getStudentProfile(studentId: string) {
  return (await api.get<ProfileResponse>(`/api/students/${studentId}/profile`))
    .data
}

export async function updateCurrentProfile(input: {
  name: string
  image: string | null
}) {
  return (await api.patch<ProfileResponse>('/api/profile', input)).data
}
