import { DashboardBreadcrumbs } from '@/components/dashboard/dashboard-breadcrumbs'
import { SidebarTrigger } from '@/components/ui/sidebar'

export function DashboardHeader() {
  return (
    <header className="flex h-10 shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear">
      <div className="flex w-full items-center gap-2 px-4 lg:gap-2 lg:px-4">
        <SidebarTrigger />
        <DashboardBreadcrumbs />
      </div>
    </header>
  )
}
