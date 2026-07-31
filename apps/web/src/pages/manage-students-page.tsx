import { CircleAlertIcon } from 'lucide-react'

import { StudentsDataTable } from '@/components/dashboard/students-data-table'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { getApiErrorMessage } from '@/lib/api-error'
import { DocumentTitle } from '@/lib/document-title'
import { useManagedStudents } from '@/hooks/use-managed-students'

export function ManageStudentsPage() {
  const { error, tableModel } = useManagedStudents()

  return (
    <>
      <DocumentTitle title="Manage Students" />
      <div className="flex min-h-full flex-col gap-4 p-4 lg:p-6">
        {error ? (
          <Alert variant="destructive">
            <CircleAlertIcon />
            <AlertTitle>Students could not be loaded</AlertTitle>
            <AlertDescription>
              {getApiErrorMessage(error)}
            </AlertDescription>
          </Alert>
        ) : null}
        <StudentsDataTable model={tableModel} />
      </div>
    </>
  )
}
