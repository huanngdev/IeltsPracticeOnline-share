import { AlertCircleIcon } from 'lucide-react'
import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom'

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { paths } from '@/routes/paths'

export function RouteErrorBoundary() {
  const error = useRouteError()
  const message = isRouteErrorResponse(error)
    ? error.statusText || 'The requested page could not be loaded.'
    : 'An unexpected error prevented this page from loading.'

  return (
    <main className="bg-background text-foreground grid min-h-svh place-items-center p-4">
      <div className="flex w-full max-w-lg flex-col gap-4">
        <Alert variant="destructive">
          <AlertCircleIcon />
          <AlertTitle>Page unavailable</AlertTitle>
          <AlertDescription>{message}</AlertDescription>
        </Alert>
        <Link to={paths.home} className={cn(buttonVariants(), 'self-start')}>
          Return home
        </Link>
      </div>
    </main>
  )
}
