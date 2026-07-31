import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import {
  deleteReadingPdfSource,
  getReadingPdfSource,
  getReadingPracticeQuestions,
  importReadingPracticePdf,
  saveReadingPdfSource,
  saveReadingPracticeQuestions,
  uploadReadingPdfDirectly,
  type ReadingPdfSource,
  type ReadingQuestionsImport,
} from '@/components/dashboard/practice-detail/practice-detail-actions'
import { practiceQueryKeys } from '@/hooks/use-practices'
import { getApiErrorMessage } from '@/lib/api-error'

const emptyQuestions: ReadingQuestionsImport = {
  model: '',
  confidence: 0,
  sections: [],
}
const maxPdfSizeBytes = 32 * 1024 * 1024

type PendingPdfChange = { type: 'replace'; file: File } | { type: 'remove' }

function countQuestions(result: ReadingQuestionsImport) {
  return result.sections.reduce(
    (sectionTotal, section) =>
      sectionTotal +
      section.questionGroups.reduce(
        (groupTotal, group) => groupTotal + group.questions.length,
        0,
      ),
    0,
  )
}

function questionsMatch(
  left: ReadingQuestionsImport,
  right: ReadingQuestionsImport,
) {
  return JSON.stringify(left) === JSON.stringify(right)
}

export function useReadingPracticeWorkspace(
  practiceId: string,
  enabled = true,
) {
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const objectUrlRef = useRef<string | null>(null)
  const selectedFileRef = useRef<File | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadedSource, setUploadedSource] = useState<ReadingPdfSource | null>(
    null,
  )
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [removePdfRequested, setRemovePdfRequested] = useState(false)
  const [draftQuestions, setDraftQuestions] =
    useState<ReadingQuestionsImport | null>(null)
  const [pendingPdfChange, setPendingPdfChange] =
    useState<PendingPdfChange | null>(null)
  const [isReplaceDialogOpen, setIsReplaceDialogOpen] = useState(false)

  const questionsQuery = useQuery({
    queryKey: practiceQueryKeys.readingQuestions(practiceId),
    queryFn: () => getReadingPracticeQuestions(practiceId),
    enabled,
  })
  const pdfSourceQuery = useQuery({
    queryKey: practiceQueryKeys.readingPdfSource(practiceId),
    queryFn: () => getReadingPdfSource(practiceId),
    enabled,
  })
  const savedQuestions = questionsQuery.data ?? emptyQuestions
  const questions = draftQuestions ?? savedQuestions
  const questionsAreDirty =
    draftQuestions !== null && !questionsMatch(draftQuestions, savedQuestions)
  const pdfIsDirty = selectedFile !== null || removePdfRequested
  const isDirty = pdfIsDirty || questionsAreDirty

  useEffect(
    () => () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    },
    [],
  )

  useEffect(() => {
    if (!isDirty) return

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [isDirty])

  useEffect(() => {
    const error = questionsQuery.error ?? pdfSourceQuery.error
    if (error) toast.error(getApiErrorMessage(error))
  }, [pdfSourceQuery.error, questionsQuery.error])

  function clearObjectUrl() {
    if (!objectUrlRef.current) return

    URL.revokeObjectURL(objectUrlRef.current)
    objectUrlRef.current = null
  }

  function resetFileInput() {
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function stagePdfReplacement(file: File) {
    clearObjectUrl()
    const objectUrl = URL.createObjectURL(file)
    objectUrlRef.current = objectUrl
    selectedFileRef.current = file
    setSelectedFile(file)
    setUploadedSource(null)
    setPreviewUrl(objectUrl)
    setRemovePdfRequested(false)
    setDraftQuestions(emptyQuestions)
    setPendingPdfChange(null)
    uploadMutation.mutate(file)
  }

  function stagePdfRemoval() {
    clearObjectUrl()
    selectedFileRef.current = null
    setSelectedFile(null)
    setUploadedSource(null)
    setPreviewUrl(null)
    setRemovePdfRequested(true)
    setDraftQuestions(emptyQuestions)
    setPendingPdfChange(null)
    resetFileInput()
  }

  function discardChanges() {
    clearObjectUrl()
    selectedFileRef.current = null
    setSelectedFile(null)
    setUploadedSource(null)
    setPreviewUrl(null)
    setRemovePdfRequested(false)
    setDraftQuestions(null)
    setPendingPdfChange(null)
    setIsReplaceDialogOpen(false)
    resetFileInput()
  }

  const uploadMutation = useMutation({
    scope: { id: `reading-pdf-${practiceId}` },
    mutationFn: async (file: File) => {
      const source = await uploadReadingPdfDirectly(file)
      if (selectedFileRef.current === file) setUploadedSource(source)
      return saveReadingPdfSource({ practiceId, source })
    },
    onSuccess: (source, file) => {
      if (selectedFileRef.current !== file) return

      queryClient.setQueryData(
        practiceQueryKeys.readingPdfSource(practiceId),
        source,
      )
      queryClient.setQueryData(
        practiceQueryKeys.readingQuestions(practiceId),
        emptyQuestions,
      )
      clearObjectUrl()
      selectedFileRef.current = null
      setSelectedFile(null)
      setUploadedSource(null)
      setPreviewUrl(null)
      setDraftQuestions(null)
      resetFileInput()
      void queryClient.invalidateQueries({
        queryKey: practiceQueryKeys.detail(practiceId),
      })
      toast.success('PDF uploaded and saved.')
    },
    onError: (error) => {
      setUploadedSource(null)
      toast.error(getApiErrorMessage(error))
    },
  })

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (selectedFile) {
        if (!uploadedSource) {
          throw new Error('Wait for the PDF upload to finish before saving')
        }
        const source = uploadedSource
        const savedSource = await saveReadingPdfSource({ practiceId, source })
        const savedQuestionDraft = questions.sections.length
          ? await saveReadingPracticeQuestions({ practiceId, questions })
          : emptyQuestions

        return {
          type: 'workspace' as const,
          source: savedSource,
          questions: savedQuestionDraft,
        }
      }

      if (removePdfRequested) {
        await deleteReadingPdfSource(practiceId)
        return { type: 'pdf' as const, source: null }
      }

      const savedQuestionDraft = await saveReadingPracticeQuestions({
        practiceId,
        questions,
      })
      return { type: 'questions' as const, questions: savedQuestionDraft }
    },
    onSuccess: (result) => {
      if (result.type === 'pdf' || result.type === 'workspace') {
        queryClient.setQueryData(
          practiceQueryKeys.readingPdfSource(practiceId),
          result.source,
        )
        queryClient.setQueryData(
          practiceQueryKeys.readingQuestions(practiceId),
          result.type === 'workspace' ? result.questions : emptyQuestions,
        )
        clearObjectUrl()
        setSelectedFile(null)
        setUploadedSource(null)
        setPreviewUrl(null)
        setRemovePdfRequested(false)
        setDraftQuestions(null)
        resetFileInput()
      } else {
        queryClient.setQueryData(
          practiceQueryKeys.readingQuestions(practiceId),
          result.questions,
        )
        setDraftQuestions(null)
      }

      void queryClient.invalidateQueries({
        queryKey: practiceQueryKeys.detail(practiceId),
      })
      toast.success('Practice changes saved.')
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })

  const generateMutation = useMutation({
    mutationFn: async () => {
      const source = selectedFile ? uploadedSource : pdfSourceQuery.data

      if (!source) {
        throw new Error('Wait for the PDF upload to finish before generating')
      }

      return importReadingPracticePdf({ practiceId, source })
    },
    onSuccess: (questions) => {
      setDraftQuestions(questions)
      toast.success('Questions generated. Review and save your changes.')
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
    onSettled: () => setIsReplaceDialogOpen(false),
  })

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    if (
      file.type !== 'application/pdf' ||
      !file.name.toLowerCase().endsWith('.pdf')
    ) {
      toast.error('Please upload a PDF file.')
      event.target.value = ''
      return
    }

    if (file.size === 0 || file.size > maxPdfSizeBytes) {
      toast.error('PDF files must be between 1 byte and 32 MB.')
      event.target.value = ''
      return
    }

    if (pdfSourceQuery.data || questions.sections.length > 0) {
      setPendingPdfChange({ type: 'replace', file })
      return
    }

    stagePdfReplacement(file)
  }

  function confirmPdfChange() {
    if (pendingPdfChange?.type === 'replace') {
      stagePdfReplacement(pendingPdfChange.file)
    } else if (pendingPdfChange?.type === 'remove') {
      stagePdfRemoval()
    }
  }

  function cancelPdfChange() {
    setPendingPdfChange(null)
    resetFileInput()
  }

  function generateQuestions() {
    if (
      (!selectedFile && !uploadedSource && !pdfSourceQuery.data) ||
      (selectedFile !== null && uploadedSource === null) ||
      removePdfRequested ||
      uploadMutation.isPending ||
      generateMutation.isPending
    )
      return

    if (questions.sections.length) {
      setIsReplaceDialogOpen(true)
      return
    }

    generateMutation.mutate()
  }

  function confirmReplaceQuestions() {
    generateMutation.mutate()
  }

  function removePdf() {
    if (selectedFile && !pdfSourceQuery.data) {
      discardChanges()
      return
    }

    if (pdfSourceQuery.data || questions.sections.length > 0) {
      setPendingPdfChange({ type: 'remove' })
      return
    }

    stagePdfRemoval()
  }

  function updateAnswer(questionId: string, answer: string) {
    setDraftQuestions((currentDraft) => {
      const current = currentDraft ?? savedQuestions
      const next = {
        ...current,
        sections: current.sections.map((section) => ({
          ...section,
          questionGroups: section.questionGroups.map((group) => ({
            ...group,
            questions: group.questions.map((question) =>
              question.id === questionId ? { ...question, answer } : question,
            ),
          })),
        })),
      }

      return next
    })
  }

  return {
    fileInputRef,
    selectedFile,
    pdfSource: removePdfRequested ? null : (pdfSourceQuery.data ?? null),
    pdfUrl:
      previewUrl ??
      (removePdfRequested ? null : (pdfSourceQuery.data?.fileUrl ?? null)),
    questions,
    questionCount: useMemo(() => countQuestions(questions), [questions]),
    hasGeneratedQuestions: questions.sections.length > 0,
    isLoading: !enabled || questionsQuery.isPending || pdfSourceQuery.isPending,
    isUploadingPdf: selectedFile !== null && uploadMutation.isPending,
    isUploading: uploadMutation.isPending,
    hasUnfinishedUpload: selectedFile !== null && uploadedSource === null,
    hasUploadedPdf: selectedFile
      ? uploadedSource !== null
      : pdfSourceQuery.data !== null && pdfSourceQuery.data !== undefined,
    isGenerating: generateMutation.isPending,
    isSaving: saveMutation.isPending,
    isDirty,
    hasPendingPdfChange: pendingPdfChange !== null,
    pendingPdfChangeType: pendingPdfChange?.type ?? null,
    isReplaceDialogOpen,
    setIsReplaceDialogOpen,
    handleFileChange,
    confirmPdfChange,
    cancelPdfChange,
    generateQuestions,
    confirmReplaceQuestions,
    removePdf,
    updateAnswer,
    saveChanges: saveMutation.mutateAsync,
    discardChanges,
  }
}

export type ReadingPracticeWorkspaceController = ReturnType<
  typeof useReadingPracticeWorkspace
>
