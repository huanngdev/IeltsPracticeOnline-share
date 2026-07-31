import { PracticeAccessGuard } from '@/components/auth/practice-access-guard'
import { DashboardLayout } from '@/components/dashboard/dashboard-layout'
import { TakePracticePage } from '@/pages/take-practice-page'

export function TakePracticeRoute() {
  return (
    <DashboardLayout showFooter={false}>
      <PracticeAccessGuard>
        <TakePracticePage />
      </PracticeAccessGuard>
    </DashboardLayout>
  )
}
