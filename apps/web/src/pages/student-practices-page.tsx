import { BookOpenCheckIcon } from 'lucide-react'

import { DashboardPagination } from '@/components/dashboard/dashboard-pagination'
import {
  PracticeCard,
  PracticeCardSkeleton,
} from '@/components/dashboard/practice-card'
import { toStudentPracticeCardModel } from '@/components/dashboard/practice-card-model'
import { StudentPracticesToolbar } from '@/components/dashboard/student-practices/student-practices-toolbar'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { useStudentPractices } from '@/hooks/use-student-practices'
import { DocumentTitle } from '@/lib/document-title'

export function StudentPracticesPage() {
  const controller = useStudentPractices()
  const { practices, isLoading, paginationModel } = controller

  return (
    <>
      <DocumentTitle title="Practices" />
      <div className="flex min-h-full flex-col gap-5 p-4 lg:p-6">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-xl font-medium tracking-normal">
            Choose your next practice
          </h1>
          <p className="text-muted-foreground max-w-2xl text-sm">
            Browse every published IELTS practice and keep track of what you
            have started or completed.
          </p>
        </div>

        <StudentPracticesToolbar controller={controller} />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {isLoading ? (
            Array.from({ length: 6 }).map((_, index) => (
              <PracticeCardSkeleton key={index} />
            ))
          ) : practices.length > 0 ? (
            practices.map((practice) => (
              <PracticeCard
                key={practice.id}
                model={toStudentPracticeCardModel(practice)}
              />
            ))
          ) : (
            <Empty className="bg-background min-h-72 rounded-xl border sm:col-span-2 xl:col-span-3">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <BookOpenCheckIcon />
                </EmptyMedia>
                <EmptyTitle>No practices found</EmptyTitle>
                <EmptyDescription>
                  Try another search, skill, progress status, or difficulty.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </div>

        {isLoading ? null : (
          <DashboardPagination model={paginationModel} className="px-0 py-0" />
        )}
      </div>
    </>
  )
}
