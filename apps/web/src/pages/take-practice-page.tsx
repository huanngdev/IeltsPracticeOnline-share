import { FileQuestionIcon } from 'lucide-react'
import { useParams } from 'react-router-dom'

import { TakePracticeWorkspace } from '@/components/dashboard/student-practices/take-practice-workspace'
import { ListeningSoundCheck } from '@/components/dashboard/student-practices/listening-exam-audio'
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
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { LinkButton } from '@/components/ui/link-button'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { useTakePractice } from '@/hooks/use-take-practice'
import { useListeningExamAudio } from '@/hooks/use-listening-exam-audio'
import { DocumentTitle } from '@/lib/document-title'
import { paths } from '@/routes/paths'

function TakePracticeSkeleton() {
  return (
    <div className="flex h-[calc(100svh-3.5rem)] min-h-0 flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between gap-4 border-b px-4">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-9 w-32" />
        <Skeleton className="h-8 w-40" />
      </div>
      <div className="grid min-h-0 flex-1 gap-3 p-3 pb-0 lg:grid-cols-[minmax(0,2fr)_minmax(20rem,1fr)] lg:p-4 lg:pb-0">
        <Skeleton className="h-full min-h-96 rounded-b-none" />
        <Skeleton className="h-full min-h-96 rounded-b-none" />
      </div>
    </div>
  )
}

export function TakePracticePage() {
  const { practiceId = '' } = useParams<{ practiceId: string }>()
  const controller = useTakePractice(practiceId)
  const {
    practice,
    practiceQuery,
    attemptStartError,
    requiresSoundCheck,
    isInitializingAttempt,
    answeredCount,
    questionCount,
    isSubmitDialogOpen,
    setIsSubmitDialogOpen,
    isSubmitting,
    submitExplicitly,
    isLeaveDialogOpen,
    isCompletingExit,
    submitAndLeave,
    cancelLeave,
    approveListeningPracticeStart,
  } = controller
  const {
    audioRef,
    audioProps,
    currentTime,
    duration,
    volume,
    isPlaying,
    hasPassedSoundCheck,
    isTestingSound,
    error: audioError,
    testSound,
    start: startAudio,
    setVolume,
  } = useListeningExamAudio(
    practice?.skill === 'listening' ? practice.audioSource.fileUrl : null,
  )

  async function startListeningPractice() {
    await startAudio()
    approveListeningPracticeStart()
  }

  const listeningAudioElement = (
    <audio
      key="listening-exam-audio"
      ref={audioRef}
      className="sr-only"
      {...audioProps}
    >
      <track kind="captions" />
    </audio>
  )

  if (practiceQuery.isPending || isInitializingAttempt) {
    return (
      <>
        {listeningAudioElement}
        <DocumentTitle title="Loading practice" />
        <TakePracticeSkeleton />
      </>
    )
  }

  if (!practice || practiceQuery.isError || attemptStartError) {
    return (
      <>
        {listeningAudioElement}
        <DocumentTitle title="Practice unavailable" />
        <Empty className="min-h-[calc(100svh-3.5rem)]">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileQuestionIcon />
            </EmptyMedia>
            <EmptyTitle>Practice unavailable</EmptyTitle>
            <EmptyDescription>
              The practice could not be started. It may have been unpublished,
              or one of its required source files may no longer be available.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <LinkButton href={paths.practices}>Back to practices</LinkButton>
          </EmptyContent>
        </Empty>
      </>
    )
  }

  if (requiresSoundCheck) {
    return (
      <>
        {listeningAudioElement}
        <DocumentTitle title={`${practice.title} sound check`} />
        <ListeningSoundCheck
          error={audioError}
          hasPassedSoundCheck={hasPassedSoundCheck}
          isTestingSound={isTestingSound}
          onTestSound={testSound}
          onStart={startListeningPractice}
        />
      </>
    )
  }

  return (
    <>
      {listeningAudioElement}
      <DocumentTitle title={practice.title} />
      <TakePracticeWorkspace
        controller={controller}
        listeningAudioStatus={{
          currentTime,
          duration,
          volume,
          isPlaying,
          error: audioError,
          setVolume,
        }}
      />
      <AlertDialog
        open={isSubmitDialogOpen}
        onOpenChange={(open) => {
          if (!isSubmitting) setIsSubmitDialogOpen(open)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit this practice?</AlertDialogTitle>
            <AlertDialogDescription>
              You answered {answeredCount} of {questionCount} questions. Your
              current answers will be saved and this attempt cannot be continued
              after submission.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>
              Continue practice
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isSubmitting}
              onClick={() => void submitExplicitly()}
            >
              {isSubmitting ? <Spinner data-icon="inline-start" /> : null}
              Submit practice
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog
        open={isLeaveDialogOpen}
        onOpenChange={(open) => {
          if (!open && !isSubmitting && !isCompletingExit) cancelLeave()
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Leave this practice?</AlertDialogTitle>
            <AlertDialogDescription>
              Leaving will submit your current answers and end this attempt. You
              will not be able to continue it later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={isSubmitting || isCompletingExit}
              onClick={cancelLeave}
            >
              Continue practice
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isSubmitting || isCompletingExit}
              onClick={() => void submitAndLeave()}
            >
              {isSubmitting || isCompletingExit ? (
                <Spinner data-icon="inline-start" />
              ) : null}
              Submit and leave
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
