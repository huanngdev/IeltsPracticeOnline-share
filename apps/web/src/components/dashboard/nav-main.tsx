import { Link } from 'react-router-dom'

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { isDashboardPath, paths } from '@/routes/paths'

export function NavMain({
  items,
  activePathname,
}: {
  items: {
    title: string
    url: string
    icon?: React.ReactNode
  }[]
  activePathname: string
}) {
  const isItemActive = (url: string) => {
    if (url === '#') return false
    if (url === paths.dashboard) return activePathname === url

    return activePathname === url || activePathname.startsWith(`${url}/`)
  }

  return (
    <SidebarGroup>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton
                tooltip={item.title}
                isActive={isItemActive(item.url)}
                disabled={!isDashboardPath(item.url)}
                render={
                  isDashboardPath(item.url) ? (
                    <Link to={item.url} />
                  ) : (
                    <button type="button" />
                  )
                }
              >
                {item.icon}
                <span>{item.title}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
