import { ClipboardCheckIcon } from 'lucide-react'

import { ManagePracticesToolbar } from '@/components/dashboard/manage-practices/manage-practices-toolbar'
import { DashboardPagination } from '@/components/dashboard/dashboard-pagination'
import {
  PracticeCard,
  PracticeCardSkeleton,
} from '@/components/dashboard/practice-card'
import { toManagedPracticeCardModel } from '@/components/dashboard/practice-card-model'
import { DocumentTitle } from '@/lib/document-title'
import { useManagePractices } from '@/hooks/use-manage-practices'

export function ManagePracticesPage() {
  const { practices, isLoading, paginationModel } = useManagePractices()

  return (
    <>
      <DocumentTitle title="Manage Practices" />
      <div className="flex min-h-full flex-col gap-5 p-4 lg:p-6">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-xl font-medium tracking-normal">
            Manage Practices
          </h1>
          <p className="text-muted-foreground max-w-2xl text-sm">
            Create IELTS Reading and Listening practices with answer keys and
            review notes.
          </p>
        </div>

        <ManagePracticesToolbar />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {isLoading ? (
            Array.from({ length: 6 }).map((_, index) => (
              <PracticeCardSkeleton key={index} />
            ))
          ) : practices.length > 0 ? (
            practices.map((practice) => (
              <PracticeCard
                key={practice.id}
                model={toManagedPracticeCardModel(practice)}
              />
            ))
          ) : (
            <div className="bg-background flex min-h-72 flex-col items-center justify-center gap-3 rounded-xl border p-6 text-center sm:col-span-2 xl:col-span-3">
              <ClipboardCheckIcon className="text-muted-foreground" />
              <div className="flex flex-col gap-1">
                <h2 className="font-heading text-lg font-medium">
                  No practices found
                </h2>
                <p className="text-muted-foreground max-w-sm text-sm">
                  Try a different search or create a new Reading or Listening
                  practice draft.
                </p>
              </div>
            </div>
          )}
        </div>
        {isLoading ? null : (
          <DashboardPagination model={paginationModel} className="px-0 py-0" />
        )}
      </div>
    </>
  )
}
