import { DashboardLayout } from '@/components/dashboard/dashboard-layout'
import { ProfilePage } from '@/pages/profile-page'

export function ProfileRoute() {
  return (
    <DashboardLayout>
      <ProfilePage />
    </DashboardLayout>
  )
}
