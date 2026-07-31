import type { ReactNode } from 'react'

import { AuthProvider } from '@/components/auth/auth-provider'
import { AppSidebar } from '@/components/dashboard/app-sidebar'
import { DashboardFooter } from '@/components/dashboard/dashboard-footer'
import { DashboardHeader } from '@/components/dashboard/dashboard-header'
import { ScrollArea } from '@/components/ui/scroll-area'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'

type DashboardLayoutProps = {
  children: ReactNode
  allowedRoles?: Array<'student' | 'teacher' | 'admin'>
  showFooter?: boolean
}

function DashboardShell({ children, showFooter = true }: DashboardLayoutProps) {
  return (
    <SidebarProvider className="h-svh min-h-0 overflow-hidden overscroll-none">
      <AppSidebar variant="inset" />
      <SidebarInset className="h-[calc(100svh-1rem)] min-h-0 overflow-hidden md:rounded-t-2xl md:rounded-b-none md:peer-data-[variant=inset]:mb-0">
        <DashboardHeader />
        <ScrollArea className="scroll-fade min-h-0 flex-1">
          {children}
        </ScrollArea>
        {showFooter ? <DashboardFooter /> : null}
      </SidebarInset>
    </SidebarProvider>
  )
}

export function DashboardLayout({
  children,
  allowedRoles,
  showFooter,
}: DashboardLayoutProps) {
  return (
    <AuthProvider requireAuth allowedRoles={allowedRoles}>
      <DashboardShell showFooter={showFooter}>{children}</DashboardShell>
    </AuthProvider>
  )
}
