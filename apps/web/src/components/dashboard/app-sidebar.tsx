import * as React from 'react'
import { Link, useLocation } from 'react-router-dom'

import { NavDocuments } from '@/components/dashboard/nav-documents'
import { NavMain } from '@/components/dashboard/nav-main'
import { NavUser } from '@/components/dashboard/nav-user'
import { GraduationCapIcon } from '@/components/ui/graduation-cap'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import type { AuthUser } from '@/stores/auth-store'
import { useAuthStore } from '@/stores/auth-store'
import { paths } from '@/routes/paths'
import {
  BookOpenCheckIcon,
  LayoutDashboardIcon,
  CircleUserRoundIcon,
  UsersIcon,
  ClipboardCheckIcon,
} from 'lucide-react'

const fallbackUser: AuthUser = {
  id: 'guest',
  name: 'Guest user',
  email: 'Not signed in',
  image: null,
  role: 'student',
}

const data = {
  navMain: [
    {
      title: 'Dashboard',
      url: paths.dashboard,
      icon: <LayoutDashboardIcon className="text-muted-foreground" />,
    },
    {
      title: 'Practices',
      url: paths.practices,
      icon: <BookOpenCheckIcon className="text-muted-foreground" />,
    },
    {
      title: 'Profile',
      url: paths.profile,
      icon: <CircleUserRoundIcon className="text-muted-foreground" />,
    },
  ],
  teacher: [
    {
      name: 'Manage Students',
      url: paths.manageStudents,
      icon: <UsersIcon className="text-muted-foreground" />,
    },
    {
      name: 'Manage Practices',
      url: paths.managePractices,
      icon: <ClipboardCheckIcon className="text-muted-foreground" />,
    },
  ],
}
export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { pathname } = useLocation()
  const user = useAuthStore((state) => state.user)
  const currentUser = user ?? fallbackUser
  const canManageTeacherSection =
    currentUser.role === 'teacher' || currentUser.role === 'admin'

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader className="shrink-0">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="p-0! group-data-[collapsible=icon]:p-0!"
              render={<Link to={paths.dashboard} />}
            >
              <GraduationCapIcon
                className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-xl"
                size={18}
              />
              <span className="sr-only">IELTS Practice</span>
              <span className="font-heading truncate text-base font-semibold group-data-[collapsible=icon]:hidden">
                IELTS Practice
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="[&_svg]:text-muted-foreground overflow-y-auto overscroll-contain">
        <NavMain items={data.navMain} activePathname={pathname} />
        {canManageTeacherSection ? (
          <NavDocuments
            items={data.teacher}
            title="Teacher"
            activePathname={pathname}
          />
        ) : null}
      </SidebarContent>
      <SidebarFooter className="shrink-0">
        <NavUser user={currentUser} />
      </SidebarFooter>
    </Sidebar>
  )
}
