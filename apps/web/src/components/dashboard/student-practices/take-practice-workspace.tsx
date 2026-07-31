import { Clock3Icon, SendIcon } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Spinner } from '@/components/ui/spinner'
import type { TakePracticeController } from '@/hooks/use-take-practice'
import { ListeningExamAudioStatus } from './listening-exam-audio'

function formatClock(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, '0'))
    .join(':')
}

export function TakePracticeWorkspace({
  controller,
  listeningAudioStatus,
}: {
  controller: TakePracticeController
  listeningAudioStatus: {
    currentTime: number
    duration: number
    volume: number
    isPlaying: boolean
    error: string | null
    setVolume: (volume: number) => void
  }
}) {
  const {
    practice,
    activeSection,
    selectedSectionId,
    setSelectedSectionId,
    answers,
    updateAnswer,
    saveAnswersOnBlur,
    clockSeconds,
    isTimed,
    questionCount,
    answeredCount,
    isAttemptActive,
    isSaving,
    hasPendingAnswers,
    isSubmitting,
    setIsSubmitDialogOpen,
  } = controller

  if (!practice || !activeSection) return null

  const completion =
    questionCount === 0 ? 0 : (answeredCount / questionCount) * 100
  return (
    <div className="flex h-[calc(100svh-4.5rem)] min-h-0 flex-col">
      <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 border-b px-4 py-2.5 lg:px-5">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            disabled={!isAttemptActive || isSubmitting}
            onClick={() => setIsSubmitDialogOpen(true)}
          >
            {isSubmitting ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <SendIcon data-icon="inline-start" />
            )}
            Submit practice
          </Button>
          <span
            className="text-muted-foreground hidden text-xs sm:inline"
            role="status"
            aria-live="polite"
          >
            {isSubmitting
              ? 'Submitting…'
              : isSaving
                ? 'Saving…'
                : hasPendingAnswers
                  ? 'Unsaved changes'
                  : 'Answers saved'}
          </span>
        </div>
        <div className="flex items-center gap-2 justify-self-start sm:justify-self-center">
          {practice.skill === 'listening' ? (
            <ListeningExamAudioStatus {...listeningAudioStatus} />
          ) : null}
          <div
            className="bg-muted/60 flex items-center gap-2 rounded-2xl px-3 py-1.5"
            role="timer"
            aria-label={`${isTimed ? 'Time remaining' : 'Elapsed time'} ${formatClock(clockSeconds)}`}
          >
            <Clock3Icon className="text-muted-foreground size-4" />
            <span className="font-mono text-base font-medium tracking-wide tabular-nums">
              {formatClock(clockSeconds)}
            </span>
            <span className="text-muted-foreground hidden text-xs md:inline">
              {isTimed ? 'remaining' : 'elapsed'}
            </span>
          </div>
        </div>

        <div className="text-muted-foreground flex min-w-0 items-center gap-2 justify-self-end text-xs">
          <span className="hidden md:inline">Answered</span>
          <span className="shrink-0 tabular-nums">
            {answeredCount}/{questionCount}
          </span>
          <Progress
            value={completion}
            className="w-16 sm:w-24"
            aria-label={`${answeredCount} of ${questionCount} questions answered`}
          />
        </div>
      </div>

      <div className="grid min-h-0 flex-1 gap-3 p-3 pb-0 lg:grid-cols-[minmax(0,2fr)_minmax(20rem,1fr)] lg:p-4 lg:pb-0">
        <Card className="h-[55svh] min-h-96 border-b-0 py-0 lg:h-full">
          <CardContent className="min-h-0 flex-1 px-0">
            <object
              data={practice.pdfSource.fileUrl}
              type="application/pdf"
              className="bg-muted/30 size-full"
              aria-label={`${practice.title} question document`}
            >
              <div className="flex size-full flex-col items-center justify-center gap-3 p-6 text-center">
                <p className="text-muted-foreground max-w-sm text-sm">
                  This browser cannot display the PDF inline. Open the source
                  file in a PDF-capable browser to read the questions.
                </p>
              </div>
            </object>
          </CardContent>
        </Card>

        <Card className="min-h-[60svh] border-b-0 py-0 lg:h-full lg:min-h-0">
          <CardContent className="flex min-h-0 flex-1 flex-col gap-4 py-4">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="practice-section">Section</FieldLabel>
                <Select
                  value={selectedSectionId}
                  onValueChange={(value) =>
                    value && setSelectedSectionId(value)
                  }
                >
                  <SelectTrigger id="practice-section" className="w-full">
                    {activeSection.title}
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {practice.sections.map((section) => (
                        <SelectItem key={section.id} value={section.id}>
                          {section.title}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            </FieldGroup>

            <Separator />

            <ScrollArea className="scroll-fade min-h-0 flex-1">
              <div className="flex flex-col gap-3 pr-3 pb-4">
                {activeSection.questionGroups.map((group) => (
                  <div key={group.id} className="flex flex-col gap-3 py-1">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="font-heading font-medium">
                        {group.title ||
                          `Questions ${group.startQuestionNumber}–${group.endQuestionNumber}`}
                      </h2>
                      <Badge variant="secondary">
                        {group.questions.length}
                      </Badge>
                    </div>
                    <FieldGroup className="gap-2">
                      {group.questions.map((question) => (
                        <Field key={question.id} orientation="horizontal">
                          <FieldLabel
                            htmlFor={`student-answer-${question.id}`}
                            className="w-7 flex-none shrink-0 justify-end tabular-nums"
                          >
                            {question.number}
                          </FieldLabel>
                          <Input
                            id={`student-answer-${question.id}`}
                            value={answers[question.id] ?? ''}
                            placeholder="Type answer"
                            autoComplete="off"
                            disabled={!isAttemptActive || isSubmitting}
                            onChange={(event) =>
                              updateAnswer(question.id, event.target.value)
                            }
                            onBlur={saveAnswersOnBlur}
                          />
                        </Field>
                      ))}
                    </FieldGroup>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
