import { useEffect, useState } from 'react'
import { ArrowRightIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

import { AppLogo } from '@/components/brand/app-logo'
import { AnimatedThemeToggler } from '@/components/theme/animated-theme-toggler'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { paths } from '@/routes/paths'

import { navItems } from './landing-data'

export function SiteHeader() {
  const [isScrolled, setIsScrolled] = useState(false)

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 0)

    updateScrollState()
    window.addEventListener('scroll', updateScrollState, { passive: true })

    return () => window.removeEventListener('scroll', updateScrollState)
  }, [])

  return (
    <header
      className={cn(
        'bg-background/80 supports-backdrop-filter:bg-background/65 sticky top-0 z-40 border-b border-transparent backdrop-blur-xl',
        isScrolled && 'border-border',
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="inline-flex min-w-0 items-center"
          aria-label="IELTS Practice home"
        >
          <AppLogo size="sm" />
        </a>
        <nav className="text-muted-foreground hidden items-center gap-6 text-sm md:flex">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="hover:text-foreground transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <AnimatedThemeToggler className="transition-none" />
          <Link
            to={paths.signUp}
            className={cn(buttonVariants({ size: 'sm' }), 'sm:h-8 sm:px-3')}
          >
            Create account
            <ArrowRightIcon data-icon="inline-end" />
          </Link>
        </div>
      </div>
    </header>
  )
}
