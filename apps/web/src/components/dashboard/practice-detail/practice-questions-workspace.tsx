import {
  FileTextIcon,
  Loader2Icon,
  PenBoxIcon,
  SparklesIcon,
  Trash2Icon,
  UploadCloudIcon,
} from 'lucide-react'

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
import { Field, FieldGroup } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import type { ReadingPracticeWorkspaceController } from '@/hooks/use-reading-practice-workspace'
import type { ReadingQuestionsImport } from './practice-detail-actions'

function formatFileSize(size: number) {
  const megabytes = size / 1024 / 1024

  if (megabytes >= 1) {
    return `${megabytes.toFixed(1)} MB`
  }

  return `${Math.max(1, Math.round(size / 1024))} KB`
}

function formatQuestionType(questionType: string) {
  return questionType
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function PdfSourceSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <Skeleton className="h-6 w-2/3 rounded-md" />
      <Skeleton className="min-h-0 flex-1 rounded-2xl" />
    </div>
  )
}

function QuestionsSkeleton() {
  return (
    <ScrollArea className="scroll-fade min-h-0 flex-1">
      <div className="flex flex-col gap-3 pr-3">
        {Array.from({ length: 3 }).map((_, sectionIndex) => (
          <div key={sectionIndex} className="flex flex-col gap-3">
            <Skeleton className="h-4 w-24 rounded-md" />
            {Array.from({ length: 2 }).map((__, groupIndex) => (
              <div
                key={groupIndex}
                className="bg-background flex flex-col gap-3 rounded-2xl border p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <Skeleton className="h-5 w-32 rounded-md" />
                    <Skeleton className="h-4 w-40 rounded-md" />
                  </div>
                  <Skeleton className="h-6 w-20 rounded-md" />
                </div>
                <Separator />
                <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
                  {Array.from({ length: 4 }).map((___, inputIndex) => (
                    <div key={inputIndex} className="flex items-center gap-2">
                      <Skeleton className="h-4 w-6 shrink-0 rounded-md" />
                      <Skeleton className="h-9 min-w-0 flex-1 rounded-md" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </ScrollArea>
  )
}

function AiGenerationStatus({ isUploading }: { isUploading: boolean }) {
  return (
    <div
      className="bg-muted/20 flex min-h-0 flex-1 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed p-6 text-center"
      role="status"
      aria-live="polite"
    >
      <Loader2Icon className="text-muted-foreground animate-spin" />
      <p className="text-muted-foreground text-sm">
        {isUploading
          ? 'Uploading PDF...'
          : 'AI is reading the PDF and generating answers...'}
      </p>
    </div>
  )
}

function AnswerInput({
  question,
  onAnswerChange,
  disabled,
}: {
  question: ReadingQuestionsImport['sections'][number]['questionGroups'][number]['questions'][number]
  onAnswerChange: (questionId: string, answer: string) => void
  disabled: boolean
}) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <label
        htmlFor={`answer-${question.id}`}
        className="text-muted-foreground w-6 shrink-0 text-right text-sm font-medium"
      >
        {question.number}
      </label>
      <Input
        id={`answer-${question.id}`}
        className="min-w-0 flex-1"
        placeholder="Answer"
        value={question.answer}
        disabled={disabled}
        onChange={(event) => onAnswerChange(question.id, event.target.value)}
      />
    </div>
  )
}

export function PracticeQuestionsWorkspace({
  workspace,
}: {
  workspace: ReadingPracticeWorkspaceController
}) {
  const {
    fileInputRef,
    selectedFile,
    pdfSource,
    pdfUrl,
    questions,
    questionCount,
    hasGeneratedQuestions,
    isLoading,
    isUploadingPdf,
    hasUploadedPdf,
    isGenerating,
    isSaving,
    hasPendingPdfChange,
    pendingPdfChangeType,
    isReplaceDialogOpen,
    setIsReplaceDialogOpen,
    handleFileChange,
    confirmPdfChange,
    cancelPdfChange,
    generateQuestions,
    confirmReplaceQuestions,
    removePdf,
    updateAnswer,
  } = workspace

  return (
    <div className="h-[calc(100vh-16rem)]">
      <div className="grid h-full grid-cols-2 rounded-2xl border">
        <Card
          className="h-full rounded-none rounded-l-2xl border-0 shadow-none"
          size="sm"
        >
          <CardHeader className="flex h-12 items-center border-b">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <CardTitle className="shrink-0">PDF source</CardTitle>
            </div>
            {pdfSource || selectedFile ? (
              <CardAction className="flex items-center gap-1 self-center">
                <div className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-sm">
                  <span className="truncate">
                    {selectedFile?.name ?? pdfSource?.fileName}
                  </span>
                  {selectedFile ? (
                    <span className="shrink-0">
                      {formatFileSize(selectedFile.size)}
                    </span>
                  ) : null}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Replace current PDF"
                  disabled={isSaving || isUploadingPdf}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <PenBoxIcon />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Remove current PDF"
                  disabled={isSaving || isUploadingPdf}
                  onClick={removePdf}
                >
                  <Trash2Icon />
                </Button>
              </CardAction>
            ) : null}
          </CardHeader>
          <CardContent className="flex min-h-0 flex-1 flex-col gap-3">
            <Input
              ref={fileInputRef}
              id="reading-pdf"
              type="file"
              accept="application/pdf"
              className="sr-only"
              onChange={handleFileChange}
            />

            {isLoading ? (
              <PdfSourceSkeleton />
            ) : pdfUrl ? (
              <div className="relative min-h-0 flex-1">
                <object
                  data={pdfUrl}
                  type="application/pdf"
                  className="bg-muted size-full rounded-2xl border"
                  aria-label="Uploaded reading PDF preview"
                >
                  <div className="flex h-full min-h-80 flex-col items-center justify-center gap-3 rounded-2xl border p-6 text-center">
                    <FileTextIcon className="text-muted-foreground" />
                    <p className="text-muted-foreground max-w-sm text-sm">
                      This browser cannot preview the PDF inline. The file is
                      still selected and ready for AI extraction.
                    </p>
                  </div>
                </object>
                {isUploadingPdf ? (
                  <div className="bg-background/80 absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl backdrop-blur-sm">
                    <Loader2Icon className="text-muted-foreground animate-spin" />
                    <p className="text-muted-foreground text-sm">
                      Uploading PDF source
                    </p>
                  </div>
                ) : null}
              </div>
            ) : (
              <FieldGroup className="size-full">
                <Field className="h-full">
                  <button
                    type="button"
                    className="bg-muted/60 focus-visible:border-ring focus-visible:ring-ring/50 flex h-full w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed p-6 text-center ring-offset-1 transition-colors focus-visible:ring-[3px] focus-visible:outline-1"
                    disabled={isSaving || isUploadingPdf}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <UploadCloudIcon className="text-muted-foreground" />
                    <span className="flex flex-col gap-1">
                      <span className="font-medium">Choose a PDF</span>
                      <span className="text-muted-foreground text-sm">
                        PDF up to 32 MB
                      </span>
                    </span>
                  </button>
                </Field>
              </FieldGroup>
            )}
          </CardContent>
        </Card>

        <Card
          className="h-full rounded-none rounded-r-2xl border-y-0 border-r-0 shadow-none"
          size="sm"
        >
          <CardHeader className="h-12 border-b">
            <CardTitle>AI questions</CardTitle>
            <CardAction className="flex flex-col gap-2 sm:flex-row sm:items-center">
              {hasGeneratedQuestions ? (
                <Badge variant="secondary">{questionCount} questions</Badge>
              ) : null}
              <Button
                type="button"
                disabled={
                  !hasUploadedPdf || isSaving || isUploadingPdf || isGenerating
                }
                onClick={generateQuestions}
              >
                {isGenerating ? (
                  <Loader2Icon
                    data-icon="inline-start"
                    className="animate-spin"
                  />
                ) : (
                  <SparklesIcon data-icon="inline-start" />
                )}
                Generate questions
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="flex min-h-0 flex-1 flex-col gap-3">
            {isGenerating ? (
              <AiGenerationStatus isUploading={isUploadingPdf} />
            ) : isLoading ? (
              <QuestionsSkeleton />
            ) : hasGeneratedQuestions ? (
              <ScrollArea className="scroll-fade min-h-0 flex-1">
                <div className="flex flex-col gap-3 pr-3">
                  {questions.sections.map((section) => (
                    <div key={section.id} className="flex flex-col gap-3">
                      <div className="text-muted-foreground text-sm font-medium">
                        {section.title}
                      </div>
                      {section.questionGroups.map((group) => (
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
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="bg-muted/40 flex min-h-0 flex-1 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed p-6 text-center">
                <SparklesIcon className="text-muted-foreground" />
                <div className="flex flex-col gap-1">
                  <div className="font-heading text-base font-medium">
                    No AI questions yet
                  </div>
                  <p className="text-muted-foreground max-w-sm text-sm">
                    Upload a PDF on the left, then generate question groups here
                    for teacher review.
                  </p>
                </div>
              </div>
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
                ? 'Saving this change will remove the current generated questions and answer keys because they belong to the existing PDF.'
                : 'After the upload completes, this PDF will be saved immediately and the current generated questions and answer keys will be removed.'}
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
            <DialogTitle>Replace generated questions?</DialogTitle>
            <DialogDescription>
              This will replace all current AI question groups and answer keys
              for this practice. Teacher edits in the answer fields will be
              removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              Cancel
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              disabled={isGenerating}
              onClick={confirmReplaceQuestions}
            >
              {isGenerating ? (
                <Loader2Icon
                  data-icon="inline-start"
                  className="animate-spin"
                />
              ) : (
                <SparklesIcon data-icon="inline-start" />
              )}
              Replace all
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
