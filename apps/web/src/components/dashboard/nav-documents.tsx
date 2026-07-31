import { Link } from 'react-router-dom'

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { isDashboardPath } from '@/routes/paths'

export function NavDocuments({
  items,
  title = 'Content',
  activePathname,
}: {
  items: {
    name: string
    url: string
    icon: React.ReactNode
  }[]
  title?: string
  activePathname: string
}) {
  const isItemActive = (url: string) => {
    if (url === '#') return false

    return activePathname === url || activePathname.startsWith(`${url}/`)
  }

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{title}</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => (
          <SidebarMenuItem key={item.name}>
            <SidebarMenuButton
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
              <span>{item.name}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  )
}
