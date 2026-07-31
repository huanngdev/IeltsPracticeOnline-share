import { Outlet } from 'react-router-dom'

import { ThemeProvider } from '@/components/theme/theme-provider'
import { Toaster } from '@/components/ui/sonner'

export function RootLayout() {
  return (
    <ThemeProvider>
      <Outlet />
      <Toaster position="bottom-right" richColors />
    </ThemeProvider>
  )
}
