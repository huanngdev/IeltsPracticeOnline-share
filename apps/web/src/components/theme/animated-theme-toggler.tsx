import { useCallback } from 'react'
import { flushSync } from 'react-dom'
import { MoonIcon, SunIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import { cn } from '@/lib/utils'

import { useTheme } from './use-theme'
import type { Theme } from './theme-types'

export type TransitionVariant =
  | 'circle'
  | 'square'
  | 'triangle'
  | 'diamond'
  | 'hexagon'
  | 'rectangle'
  | 'star'

type AnimatedThemeTogglerProps = Omit<
  React.ComponentProps<typeof Button>,
  'onClick' | 'size' | 'type' | 'variant'
> & {
  duration?: number
  variant?: TransitionVariant
  fromCenter?: boolean
  renderButtonGroup?: boolean
}

function polygonCollapsed(cx: number, cy: number, vertexCount: number): string {
  const pairs = Array.from(
    { length: vertexCount },
    () => `${cx}px ${cy}px`,
  ).join(', ')

  return `polygon(${pairs})`
}

function getThemeTransitionClipPaths(
  variant: TransitionVariant,
  cx: number,
  cy: number,
  maxRadius: number,
  viewportWidth: number,
  viewportHeight: number,
): [string, string] {
  switch (variant) {
    case 'circle':
      return [
        `circle(0px at ${cx}px ${cy}px)`,
        `circle(${maxRadius}px at ${cx}px ${cy}px)`,
      ]
    case 'square': {
      const halfW = Math.max(cx, viewportWidth - cx)
      const halfH = Math.max(cy, viewportHeight - cy)
      const halfSide = Math.max(halfW, halfH) * 1.05
      const end = [
        `${cx - halfSide}px ${cy - halfSide}px`,
        `${cx + halfSide}px ${cy - halfSide}px`,
        `${cx + halfSide}px ${cy + halfSide}px`,
        `${cx - halfSide}px ${cy + halfSide}px`,
      ].join(', ')

      return [polygonCollapsed(cx, cy, 4), `polygon(${end})`]
    }
    case 'triangle': {
      const scale = maxRadius * 2.2
      const dx = (Math.sqrt(3) / 2) * scale
      const verts = [
        `${cx}px ${cy - scale}px`,
        `${cx + dx}px ${cy + 0.5 * scale}px`,
        `${cx - dx}px ${cy + 0.5 * scale}px`,
      ].join(', ')

      return [polygonCollapsed(cx, cy, 3), `polygon(${verts})`]
    }
    case 'diamond': {
      const radius = maxRadius * Math.SQRT2
      const end = [
        `${cx}px ${cy - radius}px`,
        `${cx + radius}px ${cy}px`,
        `${cx}px ${cy + radius}px`,
        `${cx - radius}px ${cy}px`,
      ].join(', ')

      return [polygonCollapsed(cx, cy, 4), `polygon(${end})`]
    }
    case 'hexagon': {
      const radius = maxRadius * Math.SQRT2
      const verts: Array<string> = []

      for (let index = 0; index < 6; index += 1) {
        const angle = -Math.PI / 2 + (index * Math.PI) / 3
        verts.push(
          `${cx + radius * Math.cos(angle)}px ${cy + radius * Math.sin(angle)}px`,
        )
      }

      return [polygonCollapsed(cx, cy, 6), `polygon(${verts.join(', ')})`]
    }
    case 'rectangle': {
      const halfW = Math.max(cx, viewportWidth - cx)
      const halfH = Math.max(cy, viewportHeight - cy)
      const end = [
        `${cx - halfW}px ${cy - halfH}px`,
        `${cx + halfW}px ${cy - halfH}px`,
        `${cx + halfW}px ${cy + halfH}px`,
        `${cx - halfW}px ${cy + halfH}px`,
      ].join(', ')

      return [polygonCollapsed(cx, cy, 4), `polygon(${end})`]
    }
    case 'star': {
      const radius = maxRadius * Math.SQRT2 * 1.03
      const innerRatio = 0.42
      const starPolygon = (starRadius: number) => {
        const verts: Array<string> = []

        for (let index = 0; index < 5; index += 1) {
          const outerAngle = -Math.PI / 2 + (index * 2 * Math.PI) / 5
          const innerAngle = outerAngle + Math.PI / 5

          verts.push(
            `${cx + starRadius * Math.cos(outerAngle)}px ${cy + starRadius * Math.sin(outerAngle)}px`,
            `${cx + starRadius * innerRatio * Math.cos(innerAngle)}px ${cy + starRadius * innerRatio * Math.sin(innerAngle)}px`,
          )
        }

        return `polygon(${verts.join(', ')})`
      }

      return [starPolygon(Math.max(2, radius * 0.025)), starPolygon(radius)]
    }
    default:
      return [
        `circle(0px at ${cx}px ${cy}px)`,
        `circle(${maxRadius}px at ${cx}px ${cy}px)`,
      ]
  }
}

export function AnimatedThemeToggler({
  className,
  duration = 400,
  variant = 'circle',
  fromCenter = false,
  renderButtonGroup = false,
  ...props
}: AnimatedThemeTogglerProps) {
  const { theme, setTheme } = useTheme()
  const isDark = theme === 'dark'

  const setThemeWithTransition = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>, nextTheme: Theme) => {
      const button = event.currentTarget

      const applyTheme = () => {
        setTheme(nextTheme)
      }

      if (typeof document.startViewTransition !== 'function') {
        applyTheme()
        return
      }

      const viewportWidth = window.visualViewport?.width ?? window.innerWidth
      const viewportHeight = window.visualViewport?.height ?? window.innerHeight
      const rect = button.getBoundingClientRect()
      const x = fromCenter ? viewportWidth / 2 : rect.left + rect.width / 2
      const y = fromCenter ? viewportHeight / 2 : rect.top + rect.height / 2
      const maxRadius = Math.hypot(
        Math.max(x, viewportWidth - x),
        Math.max(y, viewportHeight - y),
      )
      const clipPath = getThemeTransitionClipPaths(
        variant,
        x,
        y,
        maxRadius,
        viewportWidth,
        viewportHeight,
      )
      const root = document.documentElement

      root.dataset.magicuiThemeVt = 'active'
      root.style.setProperty(
        '--magicui-theme-toggle-vt-duration',
        `${duration}ms`,
      )
      root.style.setProperty('--magicui-theme-vt-clip-from', clipPath[0])

      const cleanup = () => {
        delete root.dataset.magicuiThemeVt
        root.style.removeProperty('--magicui-theme-toggle-vt-duration')
        root.style.removeProperty('--magicui-theme-vt-clip-from')
      }

      const transition = document.startViewTransition(() => {
        flushSync(applyTheme)
      })

      if (typeof transition.finished.finally === 'function') {
        transition.finished.finally(cleanup)
      } else {
        cleanup()
      }

      transition.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath,
          },
          {
            duration,
            easing: variant === 'star' ? 'linear' : 'ease-in-out',
            fill: 'forwards',
            pseudoElement: '::view-transition-new(root)',
          },
        )
      })
    },
    [duration, fromCenter, setTheme, variant],
  )

  const toggleThemeWithTransition = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      setThemeWithTransition(event, isDark ? 'light' : 'dark')
    },
    [isDark, setThemeWithTransition],
  )

  if (renderButtonGroup) {
    return (
      <ButtonGroup className={cn('w-full', className)} aria-label="Theme mode">
        <Button
          type="button"
          size="sm"
          variant={theme === 'light' ? 'default' : 'outline'}
          className="flex-1"
          aria-pressed={theme === 'light'}
          onClick={(event) => setThemeWithTransition(event, 'light')}
          {...props}
        >
          <SunIcon data-icon="inline-start" />
          Light
        </Button>
        <Button
          type="button"
          size="sm"
          variant={theme === 'dark' ? 'default' : 'outline'}
          className="flex-1"
          aria-pressed={theme === 'dark'}
          onClick={(event) => setThemeWithTransition(event, 'dark')}
          {...props}
        >
          <MoonIcon data-icon="inline-start" />
          Dark
        </Button>
      </ButtonGroup>
    )
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      className={cn(className)}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={toggleThemeWithTransition}
      {...props}
    >
      {isDark ? <SunIcon /> : <MoonIcon />}
    </Button>
  )
}
