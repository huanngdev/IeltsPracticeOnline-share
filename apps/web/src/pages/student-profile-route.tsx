import { DashboardLayout } from '@/components/dashboard/dashboard-layout'
import { ProfilePage } from '@/pages/profile-page'

export function StudentProfileRoute() {
  return (
    <DashboardLayout allowedRoles={['teacher', 'admin']}>
      <ProfilePage studentView />
    </DashboardLayout>
  )
}
