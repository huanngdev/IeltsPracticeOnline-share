import { z } from 'zod'

import { api } from '@/lib/http'
import { uploadFilesDirectly } from '@/lib/uploadthing'

const importedQuestionSchema = z.object({
  id: z.string(),
  number: z.number().int().positive(),
  answer: z.string(),
})

const importedQuestionGroupSchema = z.object({
  id: z.string(),
  title: z.string(),
  questionType: z.string(),
  interactionType: z.string(),
  startQuestionNumber: z.number().int().positive(),
  endQuestionNumber: z.number().int().positive(),
  questions: z.array(importedQuestionSchema),
})

const importedSectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  questionGroups: z.array(importedQuestionGroupSchema),
})

export const readingQuestionsImportSchema = z.object({
  model: z.string(),
  confidence: z.number().int(),
  sections: z.array(importedSectionSchema),
})

export type ReadingQuestionsImport = z.infer<
  typeof readingQuestionsImportSchema
>

const pdfSourceSchema = z.object({
  fileName: z.string(),
  fileUrl: z.string().url(),
  uploadThingKey: z.string(),
})

export type ReadingPdfSource = z.infer<typeof pdfSourceSchema>

const listeningAudioSourceSchema = z.object({
  fileName: z.string(),
  fileUrl: z.string().url(),
  uploadThingKey: z.string(),
  durationSeconds: z.number().int().positive(),
})

const listeningContentSchema = z.object({
  pdfSource: pdfSourceSchema.nullable(),
  audioSource: listeningAudioSourceSchema.nullable(),
  transcriptText: z.string(),
  model: z.string(),
  confidence: z.number().int(),
  sections: z.array(importedSectionSchema),
})

const listeningTranscriptSchema = z.object({
  transcriptText: z.string().trim().min(1),
})

export type ListeningAudioSource = z.infer<typeof listeningAudioSourceSchema>
export type ListeningContent = z.infer<typeof listeningContentSchema>

export async function getReadingPracticeQuestions(practiceId: string) {
  const response = await api.get(
    `/api/practices/${practiceId}/reading/questions`,
  )

  return readingQuestionsImportSchema.parse(response.data)
}

export async function getReadingPdfSource(practiceId: string) {
  const response = await api.get(
    `/api/practices/${practiceId}/reading/pdf-source`,
  )

  return pdfSourceSchema.nullable().parse(response.data)
}

export async function uploadReadingPdfDirectly(file: File) {
  const [uploadedFile] = await uploadFilesDirectly('readingPdf', {
    files: [file],
  })

  if (!uploadedFile) {
    throw new Error('PDF upload did not return a stored file')
  }

  const serverData = uploadedFile?.serverData as
    | {
        key?: string
        url?: string
        name?: string
      }
    | undefined
  const fileUrl = serverData?.url ?? uploadedFile?.ufsUrl
  const uploadThingKey = serverData?.key ?? uploadedFile?.key

  if (!fileUrl || !uploadThingKey) {
    throw new Error('PDF upload did not return a stored file URL')
  }

  return {
    fileName: serverData?.name || uploadedFile.name || file.name,
    fileUrl,
    uploadThingKey,
  } satisfies ReadingPdfSource
}

export async function uploadListeningAudioDirectly(
  file: File,
  durationSeconds: number,
) {
  const [uploadedFile] = await uploadFilesDirectly('listeningAudio', {
    files: [file],
  })
  if (!uploadedFile)
    throw new Error('Audio upload did not return a stored file')

  const serverData = uploadedFile.serverData as
    { key?: string; url?: string; name?: string } | undefined
  const fileUrl = serverData?.url ?? uploadedFile.ufsUrl
  const uploadThingKey = serverData?.key ?? uploadedFile.key

  return listeningAudioSourceSchema.parse({
    fileName: serverData?.name || uploadedFile.name || file.name,
    fileUrl,
    uploadThingKey,
    durationSeconds,
  })
}

export async function saveReadingPdfSource({
  practiceId,
  source,
}: {
  practiceId: string
  source: ReadingPdfSource
}) {
  const response = await api.put(
    `/api/practices/${practiceId}/reading/pdf-source`,
    source,
  )

  return pdfSourceSchema.parse(response.data)
}

export async function deleteReadingPdfSource(practiceId: string) {
  await api.delete(`/api/practices/${practiceId}/reading/pdf-source`)
}

export async function importReadingPracticePdf({
  practiceId,
  source,
}: {
  practiceId: string
  source: ReadingPdfSource
}) {
  const response = await api.post(
    `/api/practices/${practiceId}/reading/pdf-import`,
    source,
    { timeout: 120_000 },
  )

  return readingQuestionsImportSchema.parse(response.data)
}

export async function saveReadingPracticeQuestions({
  practiceId,
  questions,
}: {
  practiceId: string
  questions: ReadingQuestionsImport
}) {
  const response = await api.put(
    `/api/practices/${practiceId}/reading/questions`,
    questions,
  )

  return readingQuestionsImportSchema.parse(response.data)
}

export async function getListeningContent(practiceId: string) {
  const response = await api.get(
    `/api/practices/${practiceId}/listening/content`,
  )
  return listeningContentSchema.parse(response.data)
}

export async function importListeningPracticePdf({
  practiceId,
  source,
  audioSource,
  transcriptText,
}: {
  practiceId: string
  source: ReadingPdfSource
  audioSource: ListeningAudioSource
  transcriptText: string
}) {
  const response = await api.post(
    `/api/practices/${practiceId}/listening/pdf-import`,
    { source, audioSource, transcriptText },
    { timeout: 360_000 },
  )
  return listeningContentSchema.parse(response.data)
}

export async function transcribeListeningPracticeAudio({
  practiceId,
  audioSource,
}: {
  practiceId: string
  audioSource: ListeningAudioSource
}) {
  const response = await api.post(
    `/api/practices/${practiceId}/listening/transcript`,
    { audioSource },
    { timeout: 660_000 },
  )
  return listeningTranscriptSchema.parse(response.data)
}

export async function formatListeningPracticeTranscript({
  practiceId,
  transcriptText,
}: {
  practiceId: string
  transcriptText: string
}) {
  const response = await api.post(
    `/api/practices/${practiceId}/listening/transcript-format`,
    { transcriptText },
    { timeout: 240_000 },
  )
  return listeningTranscriptSchema.parse(response.data)
}

export async function saveListeningPracticeAudio({
  practiceId,
  audioSource,
}: {
  practiceId: string
  audioSource: ListeningAudioSource
}) {
  const response = await api.put(
    `/api/practices/${practiceId}/listening/audio`,
    { audioSource },
  )
  return listeningAudioSourceSchema.parse(response.data)
}

export async function saveListeningContent({
  practiceId,
  content,
}: {
  practiceId: string
  content: ListeningContent
}) {
  const response = await api.put(
    `/api/practices/${practiceId}/listening/content`,
    content,
  )
  return listeningContentSchema.parse(response.data)
}
