import { DashboardLayout } from '@/components/dashboard/dashboard-layout'
import { ManagePracticesPage } from '@/pages/manage-practices-page'

export function ManagePracticesRoute() {
  return (
    <DashboardLayout allowedRoles={['teacher', 'admin']}>
      <ManagePracticesPage />
    </DashboardLayout>
  )
}
