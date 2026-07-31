import { ArrowLeftIcon, FileQuestionIcon, RotateCcwIcon } from 'lucide-react'
import { Fragment, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { StackedAudioPlayer } from '@/components/audio/player'
import { Button } from '@/components/ui/button'
import { ListeningTranscriptMarkdown } from '@/components/dashboard/listening-transcript-markdown'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { LinkButton } from '@/components/ui/link-button'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useStudentPracticeResultQuery } from '@/hooks/use-student-practices'
import { DocumentTitle } from '@/lib/document-title'
import { cn } from '@/lib/utils'
import { paths } from '@/routes/paths'
import type { StudentPracticeResult } from '@/components/dashboard/student-practices/types'

const resultAnswerClassName =
  'flex h-8 w-full min-w-0 items-center rounded-2xl border border-transparent px-2.5 py-1 text-base font-medium md:text-sm'

function formatDuration(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (hours > 0) return `${hours}h ${minutes}m`
  if (minutes > 0) return `${minutes}m ${seconds}s`
  return `${seconds}s`
}

function groupQuestions(
  questions: StudentPracticeResult['sections'][number]['questions'],
) {
  const questionsByGroup = new Map<string, typeof questions>()

  for (const question of questions) {
    const groupTitle = question.groupTitle || 'Questions'
    const groupQuestions = questionsByGroup.get(groupTitle) ?? []
    groupQuestions.push(question)
    questionsByGroup.set(groupTitle, groupQuestions)
  }

  return Array.from(questionsByGroup, ([title, groupedQuestions]) => ({
    title,
    questions: groupedQuestions,
  }))
}

function ResultPageSkeleton() {
  return (
    <div className="flex h-[calc(100svh-4.5rem)] min-h-0 flex-col">
      <div className="grid shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b px-4 py-2.5">
        <Skeleton className="h-8 w-28 rounded-2xl" />
        <div className="col-span-3 row-start-2 flex min-w-0 flex-wrap justify-center gap-x-5 gap-y-1 lg:col-span-1 lg:col-start-2 lg:row-start-1">
          <Skeleton className="h-5 w-28 rounded-md" />
          <Skeleton className="h-5 w-20 rounded-md" />
          <Skeleton className="h-5 w-24 rounded-md" />
          <Skeleton className="h-5 w-20 rounded-md" />
        </div>
        <Skeleton className="col-start-3 row-start-1 h-8 w-24 rounded-2xl" />
      </div>
      <div className="grid min-h-0 flex-1 gap-3 p-3 pb-0 lg:grid-cols-[minmax(0,2fr)_minmax(20rem,1fr)] lg:p-4 lg:pb-0">
        <Skeleton className="h-[55svh] min-h-96 rounded-b-none lg:h-full" />
        <Skeleton className="min-h-[60svh] rounded-b-none lg:h-full lg:min-h-0" />
      </div>
    </div>
  )
}

export function PracticeResultPage() {
  const { attemptId = '' } = useParams<{ attemptId: string }>()
  const navigate = useNavigate()
  const [selectedSectionId, setSelectedSectionId] = useState('')
  const resultQuery = useStudentPracticeResultQuery(attemptId)
  const result = resultQuery.data

  if (resultQuery.isPending) {
    return (
      <>
        <DocumentTitle title="Loading result" />
        <ResultPageSkeleton />
      </>
    )
  }

  if (!result || resultQuery.isError) {
    return (
      <>
        <DocumentTitle title="Result unavailable" />
        <Empty className="min-h-[60svh]">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileQuestionIcon />
            </EmptyMedia>
            <EmptyTitle>Result unavailable</EmptyTitle>
            <EmptyDescription>
              This attempt is still active, does not belong to your account, or
              no longer has enough saved information to build a result.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => navigate(paths.practices)}>
              Back to practices
            </Button>
          </EmptyContent>
        </Empty>
      </>
    )
  }

  const activeSection =
    result.sections.find((section) => section.id === selectedSectionId) ??
    result.sections[0]
  const activeCorrectCount =
    activeSection?.questions.filter((question) => question.isCorrect).length ??
    0
  const activeQuestionGroups = groupQuestions(activeSection?.questions ?? [])
  const listeningReview = result.listeningReview

  return (
    <>
      <DocumentTitle title={`${result.practice.title} result`} />
      <main className="flex h-[calc(100svh-4.5rem)] min-h-0 flex-col">
        <header className="grid shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b px-4 py-2.5 lg:px-5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="justify-self-start"
            onClick={() => navigate(paths.practices)}
          >
            <ArrowLeftIcon data-icon="inline-start" />
            <span className="hidden sm:inline">Practices</span>
            <span className="sm:hidden">Back</span>
          </Button>

          <section
            className="col-span-3 row-start-2 mx-auto flex min-w-0 flex-wrap justify-center gap-x-5 gap-y-1 text-sm lg:col-span-1 lg:col-start-2 lg:row-start-1"
            aria-label="Result summary"
          >
            <span>
              <span className="text-muted-foreground">Estimated band:</span>{' '}
              <span className="font-medium tabular-nums">
                {result.summary.estimatedBand ?? '—'}
              </span>
            </span>
            <span>
              <span className="text-muted-foreground">Score:</span>{' '}
              <span className="font-medium tabular-nums">
                {result.summary.rawScore}/{result.summary.maxScore}
              </span>
            </span>
            <span>
              <span className="text-muted-foreground">Accuracy:</span>{' '}
              <span className="font-medium tabular-nums">
                {result.summary.percentage}%
              </span>
            </span>
            <span>
              <span className="text-muted-foreground">Time:</span>{' '}
              <span className="font-medium tabular-nums">
                {formatDuration(result.attempt.durationSeconds)}
              </span>
            </span>
          </section>

          <Button
            type="button"
            size="sm"
            className="col-start-3 row-start-1 justify-self-end"
            onClick={() => navigate(paths.takePractice(result.practice.id))}
          >
            <RotateCcwIcon data-icon="inline-start" />
            <span className="hidden sm:inline">Take again</span>
            <span className="sm:hidden">Retake</span>
          </Button>
        </header>

        <div className="grid min-h-0 flex-1 gap-3 p-3 pb-0 lg:grid-cols-[minmax(0,2fr)_minmax(20rem,1fr)] lg:p-4 lg:pb-0">
          <Card className="h-[55svh] min-h-96 border-b-0 py-0 shadow-md lg:h-full">
            {result.practice.skill === 'listening' ? (
              <Tabs
                defaultValue="pdf"
                className="min-h-0 flex-1 gap-(--card-spacing)"
              >
                <CardHeader className="flex h-12 shrink-0 items-center border-b pb-0!">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="pdf">PDF</TabsTrigger>
                    <TabsTrigger value="audio">Audio</TabsTrigger>
                  </TabsList>
                </CardHeader>
                <CardContent className="flex min-h-0 flex-1 flex-col">
                  <TabsContent value="pdf" className="min-h-0">
                    {result.pdfSource ? (
                      <object
                        data={result.pdfSource.fileUrl}
                        type="application/pdf"
                        className="bg-muted/30 size-full rounded-2xl border"
                        aria-label={`${result.practice.title} question document`}
                      >
                        <div className="flex size-full flex-col items-center justify-center gap-3 p-6 text-center">
                          <p className="text-muted-foreground max-w-sm text-sm">
                            This browser cannot display the PDF inline.
                          </p>
                          <LinkButton
                            url={result.pdfSource.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            Open PDF
                          </LinkButton>
                        </div>
                      </object>
                    ) : null}
                  </TabsContent>
                  <TabsContent value="audio" className="min-h-0">
                    <div className="flex size-full min-h-0 flex-col gap-4">
                      {listeningReview?.audioSource ? (
                        <div className="flex min-w-0 flex-col gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="w-12 shrink-0 text-sm font-medium">
                              Audio
                            </span>
                            <span className="text-muted-foreground min-w-0 flex-1 truncate text-sm">
                              {listeningReview.audioSource.fileName}
                            </span>
                          </div>
                          <StackedAudioPlayer
                            sourceId={listeningReview.audioSource.fileUrl}
                            sourceUrl={listeningReview.audioSource.fileUrl}
                            title={listeningReview.audioSource.fileName}
                          />
                        </div>
                      ) : null}
                      <Separator />
                      <Field className="min-h-0 flex-1">
                        <h3 className="text-sm font-medium">Transcript</h3>
                        <div className="bg-muted/20 min-h-0 flex-1 rounded-2xl border p-4">
                          <ScrollArea className="scroll-fade size-full">
                            <ListeningTranscriptMarkdown
                              markdown={listeningReview?.transcriptText ?? ''}
                              className="pr-3 pb-4"
                            />
                          </ScrollArea>
                        </div>
                      </Field>
                    </div>
                  </TabsContent>
                </CardContent>
              </Tabs>
            ) : result.pdfSource ? (
              <CardContent className="min-h-0 flex-1 px-0">
                <object
                  data={result.pdfSource.fileUrl}
                  type="application/pdf"
                  className="bg-muted/30 size-full"
                  aria-label={`${result.practice.title} reading document`}
                >
                  <div className="flex size-full flex-col items-center justify-center gap-3 p-6 text-center">
                    <p className="text-muted-foreground max-w-sm text-sm">
                      This browser cannot display the PDF inline.
                    </p>
                    <LinkButton
                      url={result.pdfSource.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open PDF
                    </LinkButton>
                  </div>
                </object>
              </CardContent>
            ) : (
              <CardContent className="min-h-0 flex-1 px-0">
                <Empty className="size-full">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <FileQuestionIcon />
                    </EmptyMedia>
                    <EmptyTitle>PDF unavailable</EmptyTitle>
                    <EmptyDescription>
                      The reading document is no longer attached to this
                      practice.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              </CardContent>
            )}
          </Card>

          <Card className="min-h-[60svh] border-b-0 py-0 shadow-md lg:h-full lg:min-h-0">
            <CardContent className="flex min-h-0 flex-1 flex-col gap-4 py-4">
              {activeSection ? (
                <>
                  <FieldGroup>
                    <Field>
                      <div className="flex items-center justify-between gap-3">
                        <FieldLabel htmlFor="result-section">
                          Section
                        </FieldLabel>
                        <span className="text-muted-foreground text-xs tabular-nums">
                          {activeCorrectCount}/{activeSection.questions.length}{' '}
                          correct
                        </span>
                      </div>
                      <Select
                        value={activeSection.id}
                        onValueChange={(value) =>
                          value && setSelectedSectionId(value)
                        }
                      >
                        <SelectTrigger id="result-section" className="w-full">
                          {activeSection.title}
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {result.sections.map((section) => (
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
                    <div className="flex flex-col gap-6 pr-3 pb-4">
                      {activeQuestionGroups.map((group) => (
                        <section
                          key={group.title}
                          className="flex flex-col gap-3"
                        >
                          <h2 className="font-heading text-sm font-medium">
                            {group.title}
                          </h2>
                          <div className="flex flex-col gap-3">
                            {group.questions.map((question, index) => {
                              const isUnanswered =
                                question.studentAnswer.trim().length === 0
                              const studentAnswer =
                                question.studentAnswer || 'No answer'
                              const showQuestionPrompt =
                                question.prompt.trim().length > 0 &&
                                question.prompt.trim() !== group.title.trim()

                              return (
                                <Fragment key={question.id}>
                                  {index > 0 ? <Separator /> : null}
                                  <article className="flex items-start gap-2">
                                    <span className="flex h-8 w-7 shrink-0 items-center justify-end text-sm font-medium tabular-nums">
                                      {question.number}
                                    </span>
                                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                                      {showQuestionPrompt ? (
                                        <p className="text-muted-foreground text-xs leading-relaxed">
                                          {question.prompt}
                                        </p>
                                      ) : null}
                                      <div
                                        className={cn(
                                          resultAnswerClassName,
                                          isUnanswered
                                            ? 'bg-input/50 text-muted-foreground'
                                            : question.isCorrect
                                              ? 'border-success/30 bg-success/10 text-success'
                                              : 'border-destructive/30 bg-destructive/10 text-destructive',
                                        )}
                                        aria-label={`Your answer: ${studentAnswer}. ${isUnanswered ? 'Unanswered' : question.isCorrect ? 'Correct' : 'Incorrect'}`}
                                      >
                                        <span className="truncate">
                                          {studentAnswer}
                                        </span>
                                      </div>
                                      {!question.isCorrect ? (
                                        <div
                                          className={cn(
                                            resultAnswerClassName,
                                            'border-success/30 bg-success/10 text-success',
                                          )}
                                          aria-label={`Correct answer: ${question.correctAnswer}`}
                                        >
                                          <span className="mr-1 shrink-0 text-xs font-semibold">
                                            Correct answer:
                                          </span>
                                          <span className="truncate">
                                            {question.correctAnswer}
                                          </span>
                                        </div>
                                      ) : null}
                                    </div>
                                  </article>
                                </Fragment>
                              )
                            })}
                          </div>
                        </section>
                      ))}
                    </div>
                  </ScrollArea>
                </>
              ) : (
                <Empty className="size-full">
                  <EmptyHeader>
                    <EmptyTitle>No question results</EmptyTitle>
                    <EmptyDescription>
                      This attempt does not contain reviewable questions.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </>
  )
}
