import { PracticeAccessGuard } from '@/components/auth/practice-access-guard'
import { DashboardLayout } from '@/components/dashboard/dashboard-layout'
import { PracticeResultPage } from '@/pages/practice-result-page'

export function PracticeResultRoute() {
  return (
    <DashboardLayout showFooter={false}>
      <PracticeAccessGuard>
        <PracticeResultPage />
      </PracticeAccessGuard>
    </DashboardLayout>
  )
}
