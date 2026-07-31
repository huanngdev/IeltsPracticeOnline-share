import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'

import {
  formatListeningPracticeTranscript,
  getListeningContent,
  importListeningPracticePdf,
  saveListeningPracticeAudio,
  saveListeningContent,
  transcribeListeningPracticeAudio,
  uploadListeningAudioDirectly,
  uploadReadingPdfDirectly,
  type ListeningAudioSource,
  type ListeningContent,
  type ReadingPdfSource,
} from '@/components/dashboard/practice-detail/practice-detail-actions'
import { practiceQueryKeys } from '@/hooks/use-practices'
import { getApiErrorMessage } from '@/lib/api-error'

const emptyContent: ListeningContent = {
  pdfSource: null,
  audioSource: null,
  transcriptText: '',
  model: '',
  confidence: 0,
  sections: [],
}
const maxPdfSizeBytes = 32 * 1024 * 1024
const maxAudioSizeBytes = 100 * 1024 * 1024
const supportedAudioFilePattern = /\.(mp3|m4a|wav|ogg|aac)$/i

type PendingAudio = {
  file: File
  durationSeconds: number
  previewUrl: string
}

type PendingPdfChange = { type: 'replace'; file: File } | { type: 'remove' }
type GenerationPhase = 'idle' | 'transcribing' | 'generating'

function readAudioDuration(file: File) {
  return new Promise<number>((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const audio = new Audio()
    audio.preload = 'metadata'
    audio.onloadedmetadata = () => {
      const duration = Math.round(audio.duration)
      URL.revokeObjectURL(url)
      if (!Number.isFinite(duration) || duration < 1 || duration > 7200) {
        reject(
          new Error('Audio duration must be between 1 second and 2 hours.'),
        )
        return
      }
      resolve(duration)
    }
    audio.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('This browser could not read the selected audio file.'))
    }
    audio.src = url
  })
}

export function useListeningPracticeWorkspace(
  practiceId: string,
  enabled = true,
) {
  const queryClient = useQueryClient()
  const pdfInputRef = useRef<HTMLInputElement>(null)
  const audioInputRef = useRef<HTMLInputElement>(null)
  const pdfPreviewUrlRef = useRef<string | null>(null)
  const selectedPdfRef = useRef<File | null>(null)
  const pendingAudioRef = useRef<PendingAudio | null>(null)
  const [selectedPdf, setSelectedPdf] = useState<File | null>(null)
  const [uploadedPdf, setUploadedPdf] = useState<ReadingPdfSource | null>(null)
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null)
  const [draftContent, setDraftContent] = useState<ListeningContent | null>(
    null,
  )
  const [pendingAudio, setPendingAudio] = useState<PendingAudio | null>(null)
  const [uploadedAudio, setUploadedAudio] =
    useState<ListeningAudioSource | null>(null)
  const [selectedSectionId, setSelectedSectionId] = useState('')
  const [pendingPdfChange, setPendingPdfChange] =
    useState<PendingPdfChange | null>(null)
  const [isReplaceDialogOpen, setIsReplaceDialogOpen] = useState(false)
  const [generationPhase, setGenerationPhase] =
    useState<GenerationPhase>('idle')

  const contentQuery = useQuery({
    queryKey: practiceQueryKeys.listeningContent(practiceId),
    queryFn: () => getListeningContent(practiceId),
    enabled,
  })
  const savedContent = contentQuery.data ?? emptyContent
  const content = draftContent ?? savedContent
  const resolvedSectionId = content.sections.some(
    (section) => section.id === selectedSectionId,
  )
    ? selectedSectionId
    : (content.sections[0]?.id ?? '')
  const activeSection =
    content.sections.find((section) => section.id === resolvedSectionId) ?? null
  const audioSource = uploadedAudio ?? content.audioSource
  const audioState = {
    previewUrl: pendingAudio?.previewUrl ?? audioSource?.fileUrl ?? null,
    fileName: pendingAudio?.file.name ?? audioSource?.fileName ?? null,
    isReady: Boolean(pendingAudio || audioSource),
  }
  const isDirty =
    selectedPdf !== null ||
    pendingAudio !== null ||
    uploadedAudio !== null ||
    (draftContent !== null &&
      JSON.stringify(draftContent) !== JSON.stringify(savedContent))

  useEffect(() => {
    pendingAudioRef.current = pendingAudio
  }, [pendingAudio])

  useEffect(
    () => () => {
      if (pdfPreviewUrlRef.current)
        URL.revokeObjectURL(pdfPreviewUrlRef.current)
      if (pendingAudioRef.current)
        URL.revokeObjectURL(pendingAudioRef.current.previewUrl)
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
    if (contentQuery.error) toast.error(getApiErrorMessage(contentQuery.error))
  }, [contentQuery.error])

  function clearPdfPreview() {
    if (!pdfPreviewUrlRef.current) return
    URL.revokeObjectURL(pdfPreviewUrlRef.current)
    pdfPreviewUrlRef.current = null
  }

  function clearAudioDraft() {
    if (pendingAudio) URL.revokeObjectURL(pendingAudio.previewUrl)
    pendingAudioRef.current = null
    setPendingAudio(null)
    setUploadedAudio(null)
    if (audioInputRef.current) audioInputRef.current.value = ''
  }

  function discardChanges() {
    clearPdfPreview()
    clearAudioDraft()
    selectedPdfRef.current = null
    setSelectedPdf(null)
    setUploadedPdf(null)
    setPdfPreviewUrl(null)
    setDraftContent(null)
    setPendingPdfChange(null)
    setIsReplaceDialogOpen(false)
    if (pdfInputRef.current) pdfInputRef.current.value = ''
  }

  function stagePdfReplacement(file: File) {
    clearPdfPreview()
    clearAudioDraft()
    const previewUrl = URL.createObjectURL(file)
    pdfPreviewUrlRef.current = previewUrl
    selectedPdfRef.current = file
    setSelectedPdf(file)
    setUploadedPdf(null)
    setPdfPreviewUrl(previewUrl)
    setDraftContent({ ...emptyContent })
    setSelectedSectionId('')
    setPendingPdfChange(null)
    pdfUploadMutation.mutate(file)
  }

  function stagePdfRemoval() {
    clearPdfPreview()
    clearAudioDraft()
    selectedPdfRef.current = null
    setSelectedPdf(null)
    setUploadedPdf(null)
    setPdfPreviewUrl(null)
    setDraftContent({ ...emptyContent })
    setSelectedSectionId('')
    setPendingPdfChange(null)
    if (pdfInputRef.current) pdfInputRef.current.value = ''
  }

  async function handlePdfChange(event: React.ChangeEvent<HTMLInputElement>) {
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
    if (file.size < 1 || file.size > maxPdfSizeBytes) {
      toast.error('PDF files must be between 1 byte and 32 MB.')
      event.target.value = ''
      return
    }
    if (content.pdfSource || content.sections.length > 0 || selectedPdf) {
      setPendingPdfChange({ type: 'replace', file })
      return
    }
    stagePdfReplacement(file)
  }

  function removePdf() {
    if (content.pdfSource || content.sections.length > 0 || selectedPdf) {
      setPendingPdfChange({ type: 'remove' })
      return
    }
    stagePdfRemoval()
  }

  function confirmPdfChange() {
    if (pendingPdfChange?.type === 'replace') {
      stagePdfReplacement(pendingPdfChange.file)
      return
    }
    if (pendingPdfChange?.type === 'remove') stagePdfRemoval()
  }

  function cancelPdfChange() {
    setPendingPdfChange(null)
    if (pdfInputRef.current) pdfInputRef.current.value = ''
  }

  async function handleAudioChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    if (
      !file.type.startsWith('audio/') ||
      !supportedAudioFilePattern.test(file.name)
    ) {
      toast.error('Choose an MP3, M4A, WAV, OGG, or AAC audio file.')
      event.target.value = ''
      return
    }
    if (file.size < 1 || file.size > maxAudioSizeBytes) {
      toast.error('Audio files must be between 1 byte and 100 MB.')
      event.target.value = ''
      return
    }

    try {
      const durationSeconds = await readAudioDuration(file)
      const previewUrl = URL.createObjectURL(file)
      const nextPendingAudio = { file, durationSeconds, previewUrl }
      pendingAudioRef.current = nextPendingAudio
      setPendingAudio((current) => {
        if (current) URL.revokeObjectURL(current.previewUrl)
        return nextPendingAudio
      })
      setUploadedAudio(null)
      setDraftContent((current) => ({
        ...(current ?? savedContent),
        audioSource: null,
        transcriptText: '',
      }))
      audioUploadMutation.mutate({ file, durationSeconds })
    } catch (error) {
      toast.error(getApiErrorMessage(error))
      event.target.value = ''
    }
  }

  function updateTranscript(transcriptText: string) {
    setDraftContent((current) => ({
      ...(current ?? savedContent),
      transcriptText,
    }))
  }

  function updateAnswer(questionId: string, answer: string) {
    setDraftContent((current) => {
      const base = current ?? savedContent
      return {
        ...base,
        sections: base.sections.map((section) => ({
          ...section,
          questionGroups: section.questionGroups.map((group) => ({
            ...group,
            questions: group.questions.map((question) =>
              question.id === questionId ? { ...question, answer } : question,
            ),
          })),
        })),
      }
    })
  }

  function removeAudio() {
    clearAudioDraft()
    setDraftContent((current) => ({
      ...(current ?? savedContent),
      audioSource: null,
      transcriptText: '',
    }))
  }

  function getAvailableAudio() {
    if (pendingAudio) return uploadedAudio
    return content.audioSource
  }

  const pdfUploadMutation = useMutation({
    scope: { id: `listening-pdf-${practiceId}` },
    mutationFn: async (file: File) => {
      const source = await uploadReadingPdfDirectly(file)
      if (selectedPdfRef.current === file) setUploadedPdf(source)
      return saveListeningContent({
        practiceId,
        content: { ...emptyContent, pdfSource: source },
      })
    },
    onSuccess: (saved, file) => {
      if (selectedPdfRef.current !== file) return

      queryClient.setQueryData(
        practiceQueryKeys.listeningContent(practiceId),
        saved,
      )
      clearPdfPreview()
      selectedPdfRef.current = null
      setSelectedPdf(null)
      setUploadedPdf(null)
      setPdfPreviewUrl(null)
      setDraftContent(null)
      setSelectedSectionId('')
      if (pdfInputRef.current) pdfInputRef.current.value = ''
      void queryClient.invalidateQueries({
        queryKey: practiceQueryKeys.detail(practiceId),
      })
      toast.success('PDF uploaded and saved.')
    },
    onError: (error) => {
      setUploadedPdf(null)
      toast.error(getApiErrorMessage(error))
    },
  })

  const audioUploadMutation = useMutation({
    scope: { id: `listening-audio-${practiceId}` },
    mutationFn: async ({
      file,
      durationSeconds,
    }: Omit<PendingAudio, 'previewUrl'>) => {
      const audioSource = await uploadListeningAudioDirectly(
        file,
        durationSeconds,
      )
      if (pendingAudioRef.current?.file === file) {
        setUploadedAudio(audioSource)
      }
      await saveListeningPracticeAudio({ practiceId, audioSource })
      return audioSource
    },
    onSuccess: (source, input) => {
      if (pendingAudioRef.current?.file !== input.file) return

      const previewUrl = pendingAudioRef.current.previewUrl
      URL.revokeObjectURL(previewUrl)
      pendingAudioRef.current = null
      setPendingAudio(null)
      setUploadedAudio(null)
      setDraftContent((current) =>
        current ? { ...current, audioSource: source } : current,
      )
      queryClient.setQueryData<ListeningContent>(
        practiceQueryKeys.listeningContent(practiceId),
        (current) => ({
          ...(current ?? emptyContent),
          audioSource: source,
          transcriptText: '',
        }),
      )
      void queryClient.invalidateQueries({
        queryKey: practiceQueryKeys.detail(practiceId),
      })
      toast.success('Listening audio saved.')
    },
    onError: (error) => {
      setUploadedAudio(null)
      toast.error(getApiErrorMessage(error))
    },
  })

  const generateMutation = useMutation({
    mutationFn: async () => {
      const source = selectedPdf ? uploadedPdf : content.pdfSource
      if (!source)
        throw new Error('Wait for the PDF upload to finish before generating')

      const generatedAudio = getAvailableAudio()
      if (!generatedAudio)
        throw new Error('Wait for the audio upload to finish before generating')

      const canReuseTranscript =
        content.audioSource?.uploadThingKey === generatedAudio.uploadThingKey &&
        content.transcriptText.trim().length > 0
      let transcriptText = canReuseTranscript
        ? content.transcriptText.trim()
        : ''

      if (!transcriptText) {
        setGenerationPhase('transcribing')
        const transcript = await transcribeListeningPracticeAudio({
          practiceId,
          audioSource: generatedAudio,
        })
        transcriptText = transcript.transcriptText
        setDraftContent((current) => ({
          ...(current ?? content),
          pdfSource: source,
          audioSource: generatedAudio,
          transcriptText,
        }))
      }

      setGenerationPhase('generating')
      return importListeningPracticePdf({
        practiceId,
        source,
        audioSource: generatedAudio,
        transcriptText,
      })
    },
    onSuccess: (generated) => {
      if (pendingAudio) URL.revokeObjectURL(pendingAudio.previewUrl)
      setPendingAudio(null)
      setUploadedAudio(null)
      setDraftContent(generated)
      setSelectedSectionId(generated.sections[0]?.id ?? '')
      toast.success('Listening questions and transcript generated.')
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
    onSettled: () => {
      setGenerationPhase('idle')
      setIsReplaceDialogOpen(false)
    },
  })

  const formatTranscriptMutation = useMutation({
    mutationFn: async () => {
      const transcriptText = content.transcriptText.trim()
      if (!transcriptText) throw new Error('Add a transcript before formatting')
      return formatListeningPracticeTranscript({ practiceId, transcriptText })
    },
    onSuccess: ({ transcriptText }) => {
      updateTranscript(transcriptText)
      toast.success('Transcript formatted.')
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (selectedPdf && !uploadedPdf && content.sections.length > 0) {
        throw new Error(
          'Generate Listening parts from the replacement PDF before saving.',
        )
      }
      const pdfSource = selectedPdf ? uploadedPdf : content.pdfSource
      if (selectedPdf && !pdfSource) {
        throw new Error('Wait for the PDF upload to finish before saving')
      }
      const nextAudioSource = getAvailableAudio()
      if (pendingAudio && !nextAudioSource) {
        throw new Error('Wait for the audio upload to finish before saving')
      }
      return saveListeningContent({
        practiceId,
        content: { ...content, pdfSource, audioSource: nextAudioSource },
      })
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(
        practiceQueryKeys.listeningContent(practiceId),
        saved,
      )
      void queryClient.invalidateQueries({
        queryKey: practiceQueryKeys.detail(practiceId),
      })
      discardChanges()
      setSelectedSectionId(saved.sections[0]?.id ?? '')
      toast.success('Listening practice changes saved.')
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  })

  function generateQuestions() {
    if (content.sections.length) {
      setIsReplaceDialogOpen(true)
      return
    }
    generateMutation.mutate()
  }

  return {
    pdfInputRef,
    audioInputRef,
    content,
    activeSection,
    audioState,
    selectedSectionId: resolvedSectionId,
    setSelectedSectionId,
    pdfUrl: pdfPreviewUrl ?? content.pdfSource?.fileUrl ?? null,
    selectedPdf,
    questionCount: useMemo(
      () =>
        content.sections.reduce(
          (total, section) =>
            total +
            section.questionGroups.reduce(
              (groupTotal, group) => groupTotal + group.questions.length,
              0,
            ),
          0,
        ),
      [content.sections],
    ),
    hasAudio: Boolean(pendingAudio ? uploadedAudio : content.audioSource),
    hasUploadedPdf: Boolean(selectedPdf ? uploadedPdf : content.pdfSource),
    isLoading: !enabled || contentQuery.isPending,
    isUploadingPdf: pdfUploadMutation.isPending,
    isUploadingAudio: audioUploadMutation.isPending,
    isUploading: pdfUploadMutation.isPending || audioUploadMutation.isPending,
    hasUnfinishedUpload:
      (selectedPdf !== null && uploadedPdf === null) ||
      (pendingAudio !== null && uploadedAudio === null),
    isGenerating: generateMutation.isPending,
    isFormattingTranscript: formatTranscriptMutation.isPending,
    generationPhase,
    isSaving: saveMutation.isPending,
    isDirty,
    hasPendingPdfChange: pendingPdfChange !== null,
    pendingPdfChangeType: pendingPdfChange?.type ?? null,
    isReplaceDialogOpen,
    setIsReplaceDialogOpen,
    handlePdfChange,
    removePdf,
    confirmPdfChange,
    cancelPdfChange,
    handleAudioChange,
    updateTranscript,
    formatTranscript: formatTranscriptMutation.mutate,
    updateAnswer,
    removeAudio,
    generateQuestions,
    confirmReplaceQuestions: generateMutation.mutate,
    saveChanges: saveMutation.mutateAsync,
    discardChanges,
  }
}

export type ListeningPracticeWorkspaceController = ReturnType<
  typeof useListeningPracticeWorkspace
>
