import { z } from 'zod'

import { env } from '../../lib/env'

const trustedUploadThingUrlSchema = z.url().refine((value) => {
  const url = new URL(value)

  return (
    url.protocol === 'https:' &&
    env.uploadThingAllowedHosts.some(
      (host) => url.hostname === host || url.hostname.endsWith(`.${host}`),
    )
  )
}, 'File URL must point to the configured UploadThing host')

const trustedPdfUrlSchema = trustedUploadThingUrlSchema

function addUploadThingKeyUrlIssue(
  input: { fileUrl: string; uploadThingKey: string },
  context: z.RefinementCtx,
) {
  const urlKey = decodeURIComponent(
    new URL(input.fileUrl).pathname.split('/').filter(Boolean).at(-1) ?? '',
  )
  if (urlKey !== input.uploadThingKey) {
    context.addIssue({
      code: 'custom',
      path: ['uploadThingKey'],
      message: 'UploadThing file URL and key must identify the same file',
    })
  }
}

export const createPracticeSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1000).default(''),
  skill: z.enum(['reading', 'listening']),
  readingModule: z.enum(['academic', 'general_training']).default('academic'),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  isFree: z.boolean().default(true),
  priceVnd: z.number().int().min(0).default(0),
  timerSeconds: z.number().int().min(60).max(7200).nullable().default(3600),
})

export type CreatePracticeInput = z.infer<typeof createPracticeSchema>

export const updatePracticeSettingsSchema = z
  .object({
    title: z.string().trim().min(2).max(160),
    description: z.string().trim().max(1000),
    difficulty: z.enum(['easy', 'medium', 'hard']),
    readingModule: z.enum(['academic', 'general_training']),
    isFree: z.boolean(),
    priceVnd: z.number().int().min(0),
    timerSeconds: z.number().int().min(60).max(7200).nullable(),
    status: z.enum(['draft', 'published', 'archived']),
  })
  .refine((input) => input.isFree || input.priceVnd > 0, {
    message: 'Paid practices require a price greater than zero',
    path: ['priceVnd'],
  })

export type UpdatePracticeSettingsInput = z.infer<
  typeof updatePracticeSettingsSchema
>

export const practicesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce.number().int().min(6).max(48).catch(6),
  q: z.string().trim().max(100).catch(''),
  skill: z.enum(['all', 'reading', 'listening']).catch('all'),
  status: z
    .enum(['all', 'draft', 'published', 'archived', 'needs_review'])
    .catch('all'),
  difficulty: z.enum(['all', 'easy', 'medium', 'hard']).catch('all'),
})

export type PracticesQuery = z.infer<typeof practicesQuerySchema>

export const studentPracticesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce.number().int().min(6).max(48).catch(6),
  q: z.string().trim().max(100).catch(''),
  skill: z.enum(['all', 'reading', 'listening']).catch('all'),
  attemptStatus: z
    .enum(['all', 'not_started', 'in_progress', 'completed'])
    .catch('all'),
  difficulty: z.enum(['all', 'easy', 'medium', 'hard']).catch('all'),
})

export type StudentPracticesQuery = z.infer<typeof studentPracticesQuerySchema>

export const practiceAnalyticsRangeSchema = z.enum(['all', '7d', '30d', '90d'])

export const practiceAnalyticsQuerySchema = z.object({
  range: practiceAnalyticsRangeSchema.catch('all'),
})

export const practiceAnalyticsAttemptsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce.number().int().min(5).max(50).catch(10),
  q: z.string().trim().max(100).catch(''),
  range: practiceAnalyticsRangeSchema.catch('all'),
})

export type PracticeAnalyticsRange = z.infer<
  typeof practiceAnalyticsRangeSchema
>
export type PracticeAnalyticsAttemptsQuery = z.infer<
  typeof practiceAnalyticsAttemptsQuerySchema
>

const studentAttemptAnswerSchema = z.object({
  questionId: z.string().uuid(),
  response: z.string().max(1000),
})

function answersAreUnique(
  answers: Array<z.infer<typeof studentAttemptAnswerSchema>>,
) {
  return (
    new Set(answers.map((answer) => answer.questionId)).size === answers.length
  )
}

export const saveStudentAttemptAnswersSchema = z
  .object({
    answers: z.array(studentAttemptAnswerSchema).min(1).max(100),
  })
  .refine((input) => answersAreUnique(input.answers), {
    message: 'Each question may only appear once',
    path: ['answers'],
  })

export type SaveStudentAttemptAnswersInput = z.infer<
  typeof saveStudentAttemptAnswersSchema
>

export const submitStudentAttemptSchema = z
  .object({
    answers: z.array(studentAttemptAnswerSchema).max(100).default([]),
  })
  .refine((input) => answersAreUnique(input.answers), {
    message: 'Each question may only appear once',
    path: ['answers'],
  })

export type SubmitStudentAttemptInput = z.infer<
  typeof submitStudentAttemptSchema
>

export const readingPdfPageSchema = z.object({
  pageNumber: z.number().int().positive(),
  extractedText: z.string().max(100_000).default(''),
  previewImageUrl: z.string().url().optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
})

export const createReadingPracticeFromPdfSchema = z
  .object({
    fileUrl: trustedPdfUrlSchema,
    fileName: z.string().trim().min(1).max(255),
    uploadThingKey: z.string().trim().min(1),
    pageCount: z.number().int().positive().optional(),
    difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
    pages: z.array(readingPdfPageSchema).max(100).default([]),
  })
  .refine(
    (input) =>
      input.pages.some((page) => page.extractedText.trim().length > 0) ||
      input.fileName.toLowerCase().endsWith('.pdf'),
    {
      message: 'A PDF URL or extracted page text is required',
      path: ['fileUrl'],
    },
  )
  .superRefine(addUploadThingKeyUrlIssue)

export type CreateReadingPracticeFromPdfInput = z.infer<
  typeof createReadingPracticeFromPdfSchema
>

export const importUploadedReadingPdfSchema = z
  .object({
    fileUrl: trustedPdfUrlSchema,
    fileName: z
      .string()
      .trim()
      .min(1)
      .max(255)
      .refine((fileName) => fileName.toLowerCase().endsWith('.pdf'), {
        message: 'Only PDF files are supported',
      }),
    uploadThingKey: z.string().trim().min(1),
    pageCount: z.number().int().positive().optional(),
  })
  .superRefine(addUploadThingKeyUrlIssue)

export type ImportUploadedReadingPdfInput = z.infer<
  typeof importUploadedReadingPdfSchema
>

export const practiceQuestionTypeSchema = z.enum([
  'multiple_choice_single',
  'multiple_choice_multiple',
  'true_false_not_given',
  'yes_no_not_given',
  'matching_information',
  'matching_headings',
  'matching_features',
  'matching_sentence_endings',
  'sentence_completion',
  'summary_completion',
  'note_completion',
  'table_completion',
  'flow_chart_completion',
  'diagram_label_completion',
  'short_answer',
  'form_completion',
  'matching',
  'plan_map_diagram_labeling',
])

export const practiceQuestionInteractionSchema = z.enum([
  'radio',
  'checkbox',
  'text',
  'textarea',
  'select',
  'drag_and_drop',
  'image_label',
])

const practiceQuestionDraftSchema = z.object({
  id: z.string(),
  number: z.number().int().positive(),
  answer: z.string().max(1000),
})

const practiceQuestionGroupDraftSchema = z
  .object({
    id: z.string(),
    title: z.string().trim().max(160),
    questionType: practiceQuestionTypeSchema,
    interactionType: practiceQuestionInteractionSchema,
    startQuestionNumber: z.number().int().positive(),
    endQuestionNumber: z.number().int().positive(),
    questions: z.array(practiceQuestionDraftSchema).max(100),
  })
  .refine((group) => {
    const expectedNumbers = Array.from(
      { length: group.endQuestionNumber - group.startQuestionNumber + 1 },
      (_, index) => group.startQuestionNumber + index,
    )
    const questionNumbers = new Set(
      group.questions.map((question) => question.number),
    )

    return (
      group.startQuestionNumber <= group.endQuestionNumber &&
      questionNumbers.size === group.questions.length &&
      expectedNumbers.every((number) => questionNumbers.has(number))
    )
  }, 'Questions must cover the group range exactly once')

const practiceSectionDraftSchema = z.object({
  id: z.string(),
  title: z.string().trim().min(1).max(160),
  questionGroups: z.array(practiceQuestionGroupDraftSchema).max(30),
})

function addUniqueQuestionIssues(
  sections: Array<z.infer<typeof practiceSectionDraftSchema>>,
  context: z.RefinementCtx,
) {
  const seenNumbers = new Set<number>()

  for (const section of sections) {
    for (const group of section.questionGroups) {
      for (const question of group.questions) {
        if (seenNumbers.has(question.number)) {
          context.addIssue({
            code: 'custom',
            message: `Question ${question.number} appears more than once`,
            path: ['sections'],
          })
        }
        seenNumbers.add(question.number)
      }
    }
  }
}

export const readingQuestionsDraftSchema = z
  .object({
    model: z.string().max(200),
    confidence: z.number().int().min(0).max(100),
    sections: z.array(practiceSectionDraftSchema).max(10),
  })
  .superRefine((input, context) =>
    addUniqueQuestionIssues(input.sections, context),
  )

export type ReadingQuestionsDraftInput = z.infer<
  typeof readingQuestionsDraftSchema
>

export const listeningAudioSourceSchema = z
  .object({
    fileName: z
      .string()
      .trim()
      .min(1)
      .max(255)
      .refine(
        (fileName) => /\.(mp3|m4a|wav|ogg|aac)$/i.test(fileName),
        'Only supported audio files are allowed',
      ),
    fileUrl: trustedUploadThingUrlSchema,
    uploadThingKey: z.string().trim().min(1).max(500),
    durationSeconds: z.number().int().positive().max(7200),
  })
  .superRefine(addUploadThingKeyUrlIssue)

export const importListeningPracticeSchema = z.object({
  source: importUploadedReadingPdfSchema,
  audioSource: listeningAudioSourceSchema,
  transcriptText: z.string().trim().min(1).max(100_000),
})

export type ImportListeningPracticeInput = z.infer<
  typeof importListeningPracticeSchema
>

export const transcribeListeningAudioSchema = z.object({
  audioSource: listeningAudioSourceSchema,
})

export const formatListeningTranscriptSchema = z.object({
  transcriptText: z.string().trim().min(1).max(100_000),
})

export const saveListeningAudioSchema = z.object({
  audioSource: listeningAudioSourceSchema,
})

export type SaveListeningAudioInput = z.infer<typeof saveListeningAudioSchema>

export type TranscribeListeningAudioInput = z.infer<
  typeof transcribeListeningAudioSchema
>

export type FormatListeningTranscriptInput = z.infer<
  typeof formatListeningTranscriptSchema
>

export const listeningContentSchema = z
  .object({
    pdfSource: importUploadedReadingPdfSchema.nullable(),
    audioSource: listeningAudioSourceSchema.nullable(),
    transcriptText: z.string().max(100_000),
    model: z.string().max(200),
    confidence: z.number().int().min(0).max(100),
    sections: z.array(practiceSectionDraftSchema).max(4),
  })
  .superRefine((input, context) =>
    addUniqueQuestionIssues(input.sections, context),
  )

export type ListeningContentInput = z.infer<typeof listeningContentSchema>
