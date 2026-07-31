import { createContext } from 'react'

import type { Theme } from './theme-types'

export const ThemeContext = createContext<{
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
} | null>(null)
