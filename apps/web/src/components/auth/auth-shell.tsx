import { Link } from 'react-router-dom'

import { AppLogo } from '@/components/brand/app-logo'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { AnimatedThemeToggler } from '@/components/theme/animated-theme-toggler'
import { paths } from '@/routes/paths'

type AuthShellProps = {
  title: string
  description: string
  children: React.ReactNode
}

export function AuthShell({ title, description, children }: AuthShellProps) {
  return (
    <main className="bg-background text-foreground flex min-h-svh items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-md flex-col gap-6">
        <div className="flex items-center gap-2">
          <Link
            to={paths.home}
            className="inline-flex min-w-0 flex-1 items-center self-start"
            aria-label="IELTS Practice home"
          >
            <AppLogo size="sm" />
          </Link>
          <AnimatedThemeToggler />
        </div>
        <Card>
          <CardHeader className="text-left">
            <CardTitle className="text-2xl">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">{children}</CardContent>
        </Card>
      </div>
    </main>
  )
}
