import { DashboardLayout } from '@/components/dashboard/dashboard-layout'

import { PracticeDetailPage } from './practice-detail-page'

export function PracticeDetailRoute() {
  return (
    <DashboardLayout allowedRoles={['teacher', 'admin']}>
      <PracticeDetailPage />
    </DashboardLayout>
  )
}
