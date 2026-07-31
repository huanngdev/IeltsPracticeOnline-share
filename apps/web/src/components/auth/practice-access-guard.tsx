import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { CircleAlertIcon } from 'lucide-react'

import { LoadingScreen } from '@/components/layout/loading-screen'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { usePracticeAccessQuery } from '@/hooks/use-practice-access'
import { paths } from '@/routes/paths'

export function PracticeAccessGuard({ children }: { children: ReactNode }) {
  const accessQuery = usePracticeAccessQuery()

  if (accessQuery.isPending) {
    return <LoadingScreen message="Checking practice access..." />
  }

  if (accessQuery.isError || !accessQuery.data) {
    return (
      <div className="p-4 lg:p-6">
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertTitle>Practice access could not be checked</AlertTitle>
          <AlertDescription>
            Check your connection, then try again.
          </AlertDescription>
          <Button
            className="col-start-2 mt-3 w-fit"
            variant="outline"
            size="sm"
            onClick={() => void accessQuery.refetch()}
          >
            Try again
          </Button>
        </Alert>
      </div>
    )
  }

  if (!accessQuery.data.allowed) {
    return <Navigate to={paths.dashboard} replace />
  }

  return children
}
