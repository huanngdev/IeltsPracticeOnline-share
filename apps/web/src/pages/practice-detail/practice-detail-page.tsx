import {
  BarChart3Icon,
  SaveIcon,
  Settings2Icon,
  SquarePenIcon,
} from 'lucide-react'
import { useBlocker, useParams } from 'react-router-dom'

import { PracticeDifficultyBadge } from '@/components/dashboard/manage-practices/practice-badges'
import { skillLabels } from '@/components/dashboard/manage-practices/practice-labels'
import { PracticeQuestionsWorkspace } from '@/components/dashboard/practice-detail/practice-questions-workspace'
import { ListeningPracticeWorkspace } from '@/components/dashboard/practice-detail/listening-practice-workspace'
import { PracticeAnalyticsDashboard } from '@/components/dashboard/practice-detail/practice-analytics-dashboard'
import { PracticeSettings } from '@/components/dashboard/practice-detail/practice-settings'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Spinner } from '@/components/ui/spinner'
import { DocumentTitle } from '@/lib/document-title'
import { usePracticeQuery } from '@/hooks/use-practices'
import { usePracticeSettings } from '@/hooks/use-practice-settings'
import { useReadingPracticeWorkspace } from '@/hooks/use-reading-practice-workspace'
import { useListeningPracticeWorkspace } from '@/hooks/use-listening-practice-workspace'
import { usePracticeDetailSearch } from '@/hooks/use-route-search'

export function PracticeDetailPage() {
  const { practiceId = '' } = useParams<{ practiceId: string }>()
  const practiceQuery = usePracticeQuery(practiceId)
  const practice = practiceQuery.data
  const isLoadingPractice = practiceQuery.isPending
  const readingWorkspace = useReadingPracticeWorkspace(
    practiceId,
    practice?.skill === 'reading',
  )
  const listeningWorkspace = useListeningPracticeWorkspace(
    practiceId,
    practice?.skill === 'listening',
  )
  const workspace =
    practice?.skill === 'listening' ? listeningWorkspace : readingWorkspace
  const settings = usePracticeSettings(practice)
  const isDirty = workspace.isDirty || settings.isDirty
  const isSaving = workspace.isSaving || settings.isSaving
  const isUploading = workspace.isUploading
  const hasUnfinishedUpload = workspace.hasUnfinishedUpload
  const { search, updateSearch } = usePracticeDetailSearch()
  const title = practice ? settings.values.title : 'Practice detail'
  const navigationBlocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && currentLocation.pathname !== nextLocation.pathname,
  )

  async function saveChanges() {
    try {
      if (workspace.isDirty) await workspace.saveChanges()
      if (settings.isDirty) await settings.saveChanges()
    } catch {
      // Each mutation keeps its unsaved draft and displays a focused error.
    }
  }

  function discardChanges() {
    workspace.discardChanges()
    settings.discardChanges()
  }

  return (
    <>
      <DocumentTitle title={title} />
      <div className="flex min-h-full flex-col gap-5 p-4 lg:p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-heading text-xl font-medium tracking-normal">
                {title}
              </h1>
              {practice ? (
                <>
                  <Badge variant="secondary">
                    {skillLabels[practice.skill]}
                  </Badge>
                  <PracticeDifficultyBadge
                    difficulty={settings.values.difficulty}
                  />
                  <Badge
                    variant={
                      settings.values.status === 'published'
                        ? 'default'
                        : 'outline'
                    }
                  >
                    {settings.values.status === 'published'
                      ? 'Published'
                      : 'Draft'}
                  </Badge>
                </>
              ) : null}
            </div>
            <p className="text-muted-foreground max-w-3xl text-sm">
              {isLoadingPractice
                ? 'Loading practice from the backend.'
                : settings.values.description ||
                  'Build the IELTS practice document, create answerable question groups, then publish when it is ready for students.'}
            </p>
          </div>
          {isDirty ? (
            <div className="flex shrink-0 items-center gap-3 lg:justify-end">
              <span
                className="text-muted-foreground text-sm"
                role="status"
                aria-live="polite"
              >
                {isUploading
                  ? 'Uploading file'
                  : isSaving
                    ? 'Saving changes'
                    : 'Unsaved changes'}
              </span>
              <Button
                type="button"
                variant="outline"
                disabled={isSaving || isUploading || workspace.isGenerating}
                onClick={discardChanges}
              >
                Discard
              </Button>
              <Button
                type="button"
                disabled={
                  isSaving ||
                  isUploading ||
                  hasUnfinishedUpload ||
                  workspace.isGenerating ||
                  (settings.isDirty && !settings.isValid)
                }
                onClick={() => void saveChanges()}
              >
                {isSaving ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <SaveIcon data-icon="inline-start" />
                )}
                Save changes
              </Button>
            </div>
          ) : null}
        </div>

        <Tabs
          value={search.tab}
          onValueChange={(tab) =>
            updateSearch(
              { tab: tab as typeof search.tab, attemptId: null },
              { replace: false },
            )
          }
          className="min-h-0"
        >
          <TabsList variant="line">
            <TabsTrigger value="questions">
              <SquarePenIcon />
              Questions
            </TabsTrigger>
            <TabsTrigger value="settings">
              <Settings2Icon />
              Settings
            </TabsTrigger>
            <TabsTrigger value="analytics">
              <BarChart3Icon />
              Analytics
            </TabsTrigger>
          </TabsList>
          <TabsContent value="questions">
            {practice?.skill === 'listening' ? (
              <ListeningPracticeWorkspace workspace={listeningWorkspace} />
            ) : (
              <PracticeQuestionsWorkspace workspace={readingWorkspace} />
            )}
          </TabsContent>
          <TabsContent value="settings">
            {practice ? (
              <PracticeSettings practice={practice} settings={settings} />
            ) : null}
          </TabsContent>
          {search.tab === 'analytics' ? (
            <TabsContent value="analytics">
              <PracticeAnalyticsDashboard practiceId={practiceId} />
            </TabsContent>
          ) : null}
        </Tabs>
      </div>
      <AlertDialog
        open={navigationBlocker.state === 'blocked'}
        onOpenChange={(open) => {
          if (!open && navigationBlocker.state === 'blocked') {
            navigationBlocker.reset()
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription>
              {isSaving
                ? 'Your changes are currently saving. Wait for the save to finish before leaving this page.'
                : 'Your practice settings, PDF, generated questions, or answer edits have not been saved. Leaving now will discard them.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isSaving}
              onClick={() => {
                discardChanges()
                if (navigationBlocker.state === 'blocked') {
                  navigationBlocker.proceed()
                }
              }}
            >
              Discard and leave
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
