import { PracticeAccessGuard } from '@/components/auth/practice-access-guard'
import { DashboardLayout } from '@/components/dashboard/dashboard-layout'
import { StudentPracticesPage } from '@/pages/student-practices-page'

export function StudentPracticesRoute() {
  return (
    <DashboardLayout>
      <PracticeAccessGuard>
        <StudentPracticesPage />
      </PracticeAccessGuard>
    </DashboardLayout>
  )
}
