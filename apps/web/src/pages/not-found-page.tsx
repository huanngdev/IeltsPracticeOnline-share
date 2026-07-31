import { FileQuestionIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

import { buttonVariants } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { cn } from '@/lib/utils'
import { paths } from '@/routes/paths'

export function NotFoundPage() {
  return (
    <main className="bg-background text-foreground grid min-h-svh place-items-center p-4">
      <Empty className="w-full max-w-lg border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileQuestionIcon />
          </EmptyMedia>
          <EmptyTitle>Page not found</EmptyTitle>
          <EmptyDescription>
            The page you requested does not exist or has moved.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Link to={paths.home} className={cn(buttonVariants())}>
            Return home
          </Link>
        </EmptyContent>
      </Empty>
    </main>
  )
}
