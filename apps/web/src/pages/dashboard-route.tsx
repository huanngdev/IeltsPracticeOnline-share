import { DashboardLayout } from '@/components/dashboard/dashboard-layout'
import { DashboardPage } from '@/pages/dashboard-page'

export function DashboardRoute() {
  return (
    <DashboardLayout>
      <DashboardPage />
    </DashboardLayout>
  )
}
