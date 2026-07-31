import {
  FileTextIcon,
  PenBoxIcon,
  SparklesIcon,
  Trash2Icon,
  UploadCloudIcon,
} from 'lucide-react'

import { StackedAudioPlayer } from '@/components/audio/player'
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
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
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
import { Spinner } from '@/components/ui/spinner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import type { ListeningPracticeWorkspaceController } from '@/hooks/use-listening-practice-workspace'

function formatFileSize(size: number) {
  const megabytes = size / 1024 / 1024

  if (megabytes >= 1) return `${megabytes.toFixed(1)} MB`
  return `${Math.max(1, Math.round(size / 1024))} KB`
}

function formatQuestionType(questionType: string) {
  return questionType
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function PartAudioUpload({
  workspace,
}: {
  workspace: ListeningPracticeWorkspaceController
}) {
  const {
    audioInputRef,
    audioState,
    isGenerating,
    isUploadingAudio,
    isSaving,
    handleAudioChange,
    removeAudio,
  } = workspace

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex min-w-0 items-center gap-2">
        <span className="w-12 shrink-0 text-sm font-medium">Audio</span>
        <span className="text-muted-foreground min-w-0 flex-1 truncate text-sm">
          {audioState.fileName}
        </span>
        <Input
          ref={audioInputRef}
          type="file"
          accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac"
          className="sr-only"
          aria-label="Choose full Listening audio"
          onChange={(event) => void handleAudioChange(event)}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isSaving || isGenerating || isUploadingAudio}
          onClick={() => audioInputRef.current?.click()}
        >
          {isUploadingAudio ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <UploadCloudIcon data-icon="inline-start" />
          )}
          {isUploadingAudio
            ? 'Uploading'
            : audioState.isReady
              ? 'Replace'
              : 'Add audio'}
        </Button>
        {audioState.isReady ? (
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label="Remove Listening audio"
            disabled={isSaving || isGenerating || isUploadingAudio}
            onClick={removeAudio}
          >
            <Trash2Icon />
          </Button>
        ) : null}
      </div>
      {audioState.previewUrl ? (
        <StackedAudioPlayer
          key={audioState.previewUrl}
          sourceId={audioState.previewUrl}
          sourceUrl={audioState.previewUrl}
          title={audioState.fileName || 'Listening audio'}
        />
      ) : null}
    </div>
  )
}

function AnswerInput({
  question,
  onAnswerChange,
  disabled,
}: {
  question: ListeningPracticeWorkspaceController['content']['sections'][number]['questionGroups'][number]['questions'][number]
  onAnswerChange: (questionId: string, answer: string) => void
  disabled: boolean
}) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <label
        htmlFor={`listening-answer-${question.id}`}
        className="text-muted-foreground w-6 shrink-0 text-right text-sm font-medium"
      >
        {question.number}
      </label>
      <Input
        id={`listening-answer-${question.id}`}
        className="min-w-0 flex-1"
        value={question.answer}
        placeholder="Answer"
        disabled={disabled}
        onChange={(event) => onAnswerChange(question.id, event.target.value)}
      />
    </div>
  )
}

export function ListeningPracticeWorkspace({
  workspace,
}: {
  workspace: ListeningPracticeWorkspaceController
}) {
  const {
    pdfInputRef,
    content,
    activeSection,
    setSelectedSectionId,
    pdfUrl,
    selectedPdf,
    questionCount,
    hasAudio,
    hasUploadedPdf,
    isLoading,
    isGenerating,
    isFormattingTranscript,
    generationPhase,
    isUploadingPdf,
    isUploading,
    isSaving,
    hasPendingPdfChange,
    pendingPdfChangeType,
    isReplaceDialogOpen,
    setIsReplaceDialogOpen,
    handlePdfChange,
    removePdf,
    confirmPdfChange,
    cancelPdfChange,
    updateTranscript,
    formatTranscript,
    updateAnswer,
    generateQuestions,
    confirmReplaceQuestions,
  } = workspace

  return (
    <div className="h-[calc(100vh-16rem)]">
      <div className="grid h-full grid-cols-2 rounded-2xl border">
        <Card
          className="h-full rounded-none rounded-l-2xl border-0 shadow-none"
          size="sm"
        >
          <Tabs
            defaultValue="pdf"
            className="min-h-0 flex-1 gap-(--card-spacing)"
          >
            <CardHeader className="flex h-12 items-center border-b pb-0!">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="pdf">PDF</TabsTrigger>
                <TabsTrigger value="audio">Audio</TabsTrigger>
              </TabsList>
            </CardHeader>

            <CardContent className="flex min-h-0 flex-1 flex-col">
              <TabsContent value="pdf" className="min-h-0">
                <div className="flex size-full min-h-0 flex-col gap-3">
                  <Input
                    ref={pdfInputRef}
                    type="file"
                    accept="application/pdf"
                    className="sr-only"
                    onChange={(event) => void handlePdfChange(event)}
                  />
                  {pdfUrl ? (
                    <div className="flex min-w-0 items-center gap-1">
                      <span className="text-muted-foreground min-w-0 flex-1 truncate text-sm">
                        {selectedPdf?.name ?? content.pdfSource?.fileName}
                      </span>
                      {selectedPdf ? (
                        <span className="text-muted-foreground shrink-0 text-sm">
                          {formatFileSize(selectedPdf.size)}
                        </span>
                      ) : null}
                      {isUploadingPdf ? <Spinner /> : null}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Replace current PDF"
                        disabled={isSaving || isGenerating || isUploadingPdf}
                        onClick={() => pdfInputRef.current?.click()}
                      >
                        <PenBoxIcon />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Remove current PDF"
                        disabled={isSaving || isGenerating || isUploadingPdf}
                        onClick={removePdf}
                      >
                        <Trash2Icon />
                      </Button>
                    </div>
                  ) : null}

                  {isLoading ? (
                    <div className="flex min-h-0 flex-1 flex-col gap-3">
                      <Skeleton className="h-6 w-2/3 rounded-md" />
                      <Skeleton className="min-h-0 flex-1 rounded-2xl" />
                    </div>
                  ) : pdfUrl ? (
                    <object
                      data={pdfUrl}
                      type="application/pdf"
                      className="bg-muted min-h-0 w-full flex-1 rounded-2xl border"
                      aria-label="Listening question PDF preview"
                    >
                      <div className="flex h-full min-h-80 flex-col items-center justify-center gap-3 rounded-2xl border p-6 text-center">
                        <FileTextIcon className="text-muted-foreground" />
                        <p className="text-muted-foreground max-w-sm text-sm">
                          This browser cannot preview the PDF inline. The file
                          is still selected and ready for AI extraction.
                        </p>
                      </div>
                    </object>
                  ) : (
                    <FieldGroup className="min-h-0 flex-1">
                      <Field className="h-full">
                        <button
                          type="button"
                          className="bg-muted/60 focus-visible:border-ring focus-visible:ring-ring/50 flex h-full w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed p-6 text-center ring-offset-1 transition-colors focus-visible:ring-[3px] focus-visible:outline-1"
                          disabled={isSaving || isUploadingPdf}
                          onClick={() => pdfInputRef.current?.click()}
                        >
                          <UploadCloudIcon className="text-muted-foreground" />
                          <span className="flex flex-col gap-1">
                            <span className="font-medium">Choose a PDF</span>
                            <span className="text-muted-foreground text-sm">
                              Include all four parts and questions 1–40.
                            </span>
                          </span>
                        </button>
                      </Field>
                    </FieldGroup>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="audio" className="min-h-0">
                <div className="flex size-full min-h-0 flex-col gap-4">
                  <PartAudioUpload workspace={workspace} />
                  <Separator />
                  <Field className="min-h-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <FieldLabel htmlFor="listening-transcript">
                        Transcript
                      </FieldLabel>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={
                          !content.transcriptText.trim() ||
                          isSaving ||
                          isGenerating ||
                          isFormattingTranscript
                        }
                        onClick={() => formatTranscript()}
                      >
                        {isFormattingTranscript ? (
                          <Spinner data-icon="inline-start" />
                        ) : (
                          <SparklesIcon data-icon="inline-start" />
                        )}
                        {isFormattingTranscript
                          ? 'Formatting'
                          : 'Format transcript'}
                      </Button>
                    </div>
                    <Textarea
                      id="listening-transcript"
                      value={content.transcriptText}
                      className="field-sizing-fixed min-h-0 flex-1 resize-none overflow-y-auto"
                      disabled={isSaving || isFormattingTranscript}
                      onChange={(event) => updateTranscript(event.target.value)}
                    />
                  </Field>
                </div>
              </TabsContent>
            </CardContent>
          </Tabs>
        </Card>

        <Card
          className="h-full rounded-none rounded-r-2xl border-y-0 border-r-0 shadow-none"
          size="sm"
        >
          <CardHeader className="h-12 border-b">
            <CardTitle>Listening parts</CardTitle>
            <CardAction className="flex flex-col gap-2 sm:flex-row sm:items-center">
              {content.sections.length ? (
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">
                    {content.sections.length}/4 parts
                  </Badge>
                  <Badge variant="outline">{questionCount}/40 questions</Badge>
                </div>
              ) : null}
              <Button
                type="button"
                disabled={
                  !pdfUrl ||
                  !hasUploadedPdf ||
                  !hasAudio ||
                  isUploading ||
                  isSaving ||
                  isGenerating
                }
                onClick={generateQuestions}
              >
                {isGenerating ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <SparklesIcon data-icon="inline-start" />
                )}
                Generate questions
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="flex min-h-0 flex-1 flex-col gap-3">
            {isGenerating ? (
              <div
                className="bg-muted/20 flex min-h-0 flex-1 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed p-6 text-center"
                role="status"
                aria-live="polite"
              >
                <Spinner className="text-muted-foreground" />
                <p className="text-muted-foreground text-sm">
                  {generationPhase === 'transcribing'
                    ? 'Transcribing audio...'
                    : 'Formatting transcript and generating questions...'}
                </p>
              </div>
            ) : activeSection ? (
              <>
                <FieldGroup className="shrink-0">
                  <Field>
                    <FieldLabel htmlFor="listening-part">Part</FieldLabel>
                    <Select
                      value={activeSection.id}
                      onValueChange={(value) =>
                        value && setSelectedSectionId(value)
                      }
                    >
                      <SelectTrigger id="listening-part" className="w-full">
                        {activeSection.title}
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {content.sections.map((section) => (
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
                      <div
                        key={group.id}
                        className="bg-background flex flex-col gap-3 rounded-2xl border p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 flex-col gap-1">
                            <div className="font-medium">
                              {group.title || 'Question group'}
                            </div>
                            <div className="text-muted-foreground text-sm">
                              {formatQuestionType(group.questionType)}
                            </div>
                          </div>
                          <Badge variant="outline">
                            {group.questions.length} questions
                          </Badge>
                        </div>
                        <Separator />
                        <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
                          {group.questions.map((question) => (
                            <AnswerInput
                              key={question.id}
                              question={question}
                              onAnswerChange={updateAnswer}
                              disabled={isSaving || isGenerating}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </>
            ) : (
              <Empty className="border">
                <EmptyHeader>
                  <EmptyTitle>No questions yet</EmptyTitle>
                  <EmptyDescription>
                    Add the PDF and audio sources, then generate the Listening
                    questions.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          </CardContent>
        </Card>
      </div>

      <AlertDialog
        open={hasPendingPdfChange}
        onOpenChange={(open) => {
          if (!open) cancelPdfChange()
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingPdfChangeType === 'remove'
                ? 'Remove this PDF?'
                : 'Replace this PDF?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingPdfChangeType === 'remove'
                ? 'Saving this change will remove the current Listening parts, answers, transcript, and audio because they belong to the existing PDF.'
                : 'After the upload completes, this PDF will be saved immediately and the current Listening parts, answers, transcript, and audio will be removed.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={cancelPdfChange}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmPdfChange}>
              {pendingPdfChangeType === 'remove'
                ? 'Stage removal'
                : 'Replace and save'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={isReplaceDialogOpen} onOpenChange={setIsReplaceDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Regenerate all Listening parts?</DialogTitle>
            <DialogDescription>
              This regenerates the question structure and replaces answer edits
              using the current PDF and transcript.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              Cancel
            </DialogClose>
            <Button
              variant="destructive"
              onClick={() => confirmReplaceQuestions()}
            >
              Regenerate parts
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
