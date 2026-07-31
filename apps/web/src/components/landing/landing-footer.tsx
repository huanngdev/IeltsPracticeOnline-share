import { ArrowUpRightIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

import { AppLogo } from '@/components/brand/app-logo'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { paths } from '@/routes/paths'

const footerGroups = [
  {
    title: 'Platform',
    links: ['Reading practice', 'Listening practice', 'Instant results'],
  },
  {
    title: 'Teachers',
    links: ['Practice management', 'Student access', 'Analytics'],
  },
  {
    title: 'Students',
    links: ['Exam workspace', 'Attempt history', 'Result review'],
  },
]

export function LandingFooter() {
  return (
    <footer className="bg-muted/30 border-t">
      <div className="mx-auto grid w-full max-w-7xl gap-12 px-4 py-14 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:px-8 lg:py-16">
        <div className="flex max-w-xl flex-col items-start gap-5">
          <AppLogo />
          <p className="text-muted-foreground max-w-md leading-relaxed">
            A teacher-led IELTS practice platform for creating, delivering, and
            reviewing secure Reading and Listening tests.
          </p>
          <Link to={paths.signUp} className={cn(buttonVariants())}>
            Create your account
            <ArrowUpRightIcon data-icon="inline-end" />
          </Link>
        </div>

        <div className="grid gap-8 sm:grid-cols-3">
          {footerGroups.map((group) => (
            <div key={group.title}>
              <h2 className="text-sm font-medium">{group.title}</h2>
              <ul className="text-muted-foreground mt-4 space-y-2.5 text-sm">
                {group.links.map((link) => (
                  <li key={link}>{link}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t">
        <div className="text-muted-foreground mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-5 text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© 2026 IELTS Practice.</p>
          <p>Reading, listening, access control, and actionable results.</p>
        </div>
      </div>
    </footer>
  )
}
