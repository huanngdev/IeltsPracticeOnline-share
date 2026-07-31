import { getTeacherAccessSession } from '../../infra/auth/role-access'

export async function getManagementSession(headers: Headers) {
  return getTeacherAccessSession(headers)
}
