import { DashboardLayout } from '@/components/dashboard/dashboard-layout'
import { ManageStudentsPage } from '@/pages/manage-students-page'

export function ManageStudentsRoute() {
  return (
    <DashboardLayout allowedRoles={['teacher', 'admin']}>
      <ManageStudentsPage />
    </DashboardLayout>
  )
}
