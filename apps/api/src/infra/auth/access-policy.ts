export const teacherAccessRoles = ['admin', 'teacher'] as const

export type TeacherAccessRole = (typeof teacherAccessRoles)[number]

const teacherAccessRoleSet = new Set<string>(teacherAccessRoles)

export function hasTeacherAccess(role: string | null) {
  return role !== null && teacherAccessRoleSet.has(role)
}

export function canAccessStudentPractices(
  role: string | null,
  studentPermission: boolean,
) {
  return hasTeacherAccess(role) || (role === 'student' && studentPermission)
}
