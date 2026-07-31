export const paths = {
  home: '/',
  signIn: '/sign-in',
  signUp: '/sign-up',
  dashboard: '/dashboard',
  profile: '/dashboard/profile',
  practices: '/dashboard/practices',
  takePractice: (practiceId: string) =>
    `/dashboard/practices/${practiceId}/take`,
  practiceResult: (attemptId: string) =>
    `/dashboard/practice-results/${attemptId}`,
  manageStudents: '/dashboard/manage-students',
  studentProfile: (studentId: string) =>
    `/dashboard/manage-students/${studentId}`,
  managePractices: '/dashboard/manage-practices',
  practiceDetail: (practiceId: string) =>
    `/dashboard/manage-practices/${practiceId}`,
} as const

export type DashboardPath =
  | typeof paths.dashboard
  | typeof paths.practices
  | typeof paths.profile
  | typeof paths.manageStudents
  | typeof paths.managePractices

export function isDashboardPath(path: string): path is DashboardPath {
  return (
    path === paths.dashboard ||
    path === paths.profile ||
    path === paths.practices ||
    path === paths.manageStudents ||
    path === paths.managePractices
  )
}
