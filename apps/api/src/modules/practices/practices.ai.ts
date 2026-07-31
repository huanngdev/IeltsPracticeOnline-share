import type { FilePart, ModelMessage, TextPart } from 'ai'
import { generateObject, generateText } from 'ai'
import { z } from 'zod'

import { getOpenRouter } from '../../infra/ai/openrouter'
import { transcribeListeningAudio } from '../../infra/ai/openrouter-transcription'
import { env } from '../../lib/env'
import { logger } from '../../lib/logger'

import type { CreateReadingPracticeFromPdfInput } from './practices.schema'

type ReadingPracticePdfFileInput = {
  fileName: string
  fileBytes: Uint8Array
}

type AiImportContext = {
  source: 'file-upload' | 'pdf-url'
  fileName: string
  fileSizeBytes?: number
  pageCount?: number
  extractedPageCount?: number
}

type PracticeSkill = 'reading' | 'listening'

const maxDisplayTitleLength = 160
const maxAiGeneratedTitleLength = 2000
const maxTranscriptCharacters = 100_000
const readingImportSystemPrompt = [
  'You are a meticulous IELTS Reading assessment editor.',
  'Read the entire document before producing structured data. Treat the printed instruction immediately before each numbered range as the source of truth for questionType.',
  'Classify true_false_not_given only when the instruction explicitly offers TRUE, FALSE, and NOT GIVEN. Its answers must use exactly TRUE, FALSE, or NOT GIVEN.',
  'Classify yes_no_not_given only when the instruction explicitly offers YES, NO, and NOT GIVEN. Its answers must use exactly YES, NO, or NOT GIVEN.',
  'When learners choose a labelled paragraph, advertisement, person, place, or other source such as A-C, classify it as matching_information. Letter answers are valid for matching tasks and do not automatically mean multiple choice.',
  'Example: an instruction asking which car rental agency A-C matches Questions 1-7 is matching_information, with answers such as C, A, B. It is not true_false_not_given.',
  'Use multiple_choice_single or multiple_choice_multiple only when the instruction asks learners to choose answer options for a question.',
  'Create exactly one questionGroup for each printed instruction and inclusive question range. A printed block titled "Questions 1-4" must be one group containing answers 1, 2, 3, and 4; never emit one group per answer.',
  'Keep every question group inside the IELTS section where its printed instruction appears. Do not create a new section when the question type changes, and do not repeat the same section or question range.',
  'Each group title, startQuestionNumber, endQuestionNumber, and answers array must describe the same complete range.',
  'If the PDF includes a printed answer key, transcribe it exactly. Otherwise solve each question from the passages and instructions. Never invent an answer without checking it against the document.',
  'Audit every group for agreement between its printed instruction, question type, interaction type, number range, and answer format.',
].join('\n')

const listeningImportSystemPrompt = [
  'You are a meticulous IELTS Listening assessment editor.',
  'Read the entire question document and the full-test transcript before producing structured data.',
  'The document must contain four Listening parts and exactly 40 numbered answer slots.',
  'Use the printed answer key when one exists. Otherwise solve each question by matching its PDF instructions and answer slot to evidence in the transcript for that same part.',
  'Never invent an answer without evidence in either the printed answer key or the matching audio transcript.',
  'Treat the printed instruction immediately before each numbered range as the source of truth for questionType.',
  'Use multiple_choice_single or multiple_choice_multiple only when learners choose listed options.',
  'Use plan_map_diagram_labeling for map, plan, or diagram labels and the matching/completion types that best match each printed instruction.',
  'Create exactly one questionGroup for each printed instruction and inclusive question range.',
  'Keep each group inside its printed Listening part and do not duplicate a range.',
  'Audit every group for agreement between its instruction, type, interaction, range, and answer evidence.',
].join('\n')

export const listeningTranscriptFormatSystemPrompt = [
  'You are a meticulous IELTS Listening transcript editor.',
  'Return only clean Markdown. Do not wrap the output in a code fence and do not add frontmatter.',
  'Your job is formatting, not rewriting: preserve every spoken word, answer-bearing detail, number, date, time, price, address, name, spelling, and original sequence.',
  'Never summarize, omit, paraphrase, translate, explain, answer questions, or invent dialogue, headings, speaker identities, or missing content.',
  'Correct punctuation, capitalization, spacing, and obvious speech-to-text sentence boundaries only when the intended wording is unambiguous.',
  'Use ## Part 1 through ## Part 4 only where the transcript provides clear evidence of that boundary. Use ### headings for clearly announced subsections when useful.',
  'Put each speaker turn in its own paragraph. Begin it with a bold label such as **Tutor:** or **Student:** only when the identity or role is explicit or reliably established by the dialogue; otherwise use neutral labels such as **Speaker 1:** consistently.',
  'Use bullet or numbered lists only when the speakers actually enumerate items. Preserve repetitions and false starts when they affect meaning.',
  'Use italics for explicit non-speech cues such as music or pauses. Use a horizontal rule between clearly identified test parts.',
  'Do not use tables, links, blockquotes, HTML, or code blocks.',
  'Before returning, verify that the Markdown contains the complete transcript in its original order and that no factual content changed.',
].join('\n')

function unwrapMarkdownFence(value: string) {
  const match = value.trim().match(/^```(?:md|markdown)?\s*\n([\s\S]*?)\n```$/i)
  return (match?.[1] ?? value).trim()
}

function transcriptContentForIntegrity(value: string) {
  return value
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => {
      if (/^\s{0,3}#{1,6}\s+/.test(line)) return ''
      if (/^\s*(?:[-*_]\s*){3,}$/.test(line)) return ''

      return line
        .replace(/^\s*(?:[-+*]|\d+[.)])\s+/, '')
        .replace(/[*_`~]/g, '')
        .replace(/^\s*[\p{L}][\p{L}\p{N} .'-]{0,60}:\s+/u, '')
    })
    .join('\n')
}

function transcriptTokenCounts(value: string) {
  const counts = new Map<string, number>()
  for (const token of transcriptContentForIntegrity(value)
    .toLocaleLowerCase('en')
    .match(/[\p{L}\p{N}]+/gu) ?? []) {
    counts.set(token, (counts.get(token) ?? 0) + 1)
  }
  return counts
}

export function doesFormattedTranscriptPreserveSource(
  source: string,
  formatted: string,
) {
  const formattedCounts = transcriptTokenCounts(formatted)
  for (const [token, count] of transcriptTokenCounts(source)) {
    if ((formattedCounts.get(token) ?? 0) < count) return false
  }
  return true
}

export async function formatListeningTranscriptWithAi(
  transcriptText: string,
  { fallbackToSource = false }: { fallbackToSource?: boolean } = {},
) {
  const openRouter = getOpenRouter()
  const model = env.openRouterListeningTranscriptFormatModel
  const startedAt = performance.now()

  logger.info('Listening transcript formatting started', {
    model,
    transcriptCharacters: transcriptText.length,
  })

  try {
    const result = await generateText({
      model: openRouter.chat(model, {
        provider: {
          data_collection: 'deny',
          require_parameters: true,
          sort: 'throughput',
        },
        usage: { include: true },
      }),
      instructions: listeningTranscriptFormatSystemPrompt,
      prompt: `Format this complete IELTS Listening transcript as Markdown:\n\n${transcriptText}`,
      temperature: 0.1,
      maxOutputTokens: 30_000,
      abortSignal: AbortSignal.timeout(180_000),
    })
    const formattedTranscriptResult = z
      .string()
      .trim()
      .min(1)
      .max(maxTranscriptCharacters)
      .safeParse(unwrapMarkdownFence(result.text))
    if (!formattedTranscriptResult.success) {
      throw new Error('AI returned invalid transcript Markdown')
    }
    const formattedTranscript = formattedTranscriptResult.data
    if (
      !doesFormattedTranscriptPreserveSource(
        transcriptText,
        formattedTranscript,
      )
    ) {
      throw new Error(
        'AI transcript formatting did not preserve all source content',
      )
    }

    logger.success('Listening transcript formatting completed', {
      model,
      durationMs: Math.round(performance.now() - startedAt),
      inputCharacters: transcriptText.length,
      outputCharacters: formattedTranscript.length,
    })
    return formattedTranscript
  } catch (error) {
    const meta = {
      model,
      durationMs: Math.round(performance.now() - startedAt),
      transcriptCharacters: transcriptText.length,
      error: getErrorMeta(error),
    }
    if (fallbackToSource) {
      logger.warn(
        'Listening transcript formatting failed; using source transcript',
        meta,
      )
      return transcriptText
    }

    logger.error('Listening transcript formatting failed', meta)
    throw error
  }
}

function buildImportTask(fileName: string, skill: PracticeSkill) {
  if (skill === 'listening') {
    return [
      'Create a structured IELTS Listening practice draft from this question PDF and its full-test audio transcript.',
      'Return only the requested structured data.',
      'Detect exactly four parts and question groups from the PDF, then determine every answer from 1 through 40 using the PDF together with the matching part transcript.',
      'Do not return transcripts, long descriptions, instructions, options, prompts, explanations, or evidence.',
      'Prefer a printed answer key when present. Otherwise use transcript evidence and lower confidence when the match is uncertain.',
      'Keep titles short, for example "Part 1" and "Questions 1-10".',
      `File name: ${fileName}`,
    ].join('\n\n')
  }

  return [
    'Create a structured IELTS Reading practice draft from this PDF.',
    'Return only the requested structured data.',
    'Detect sections, question groups, and the answer for every numbered answer slot.',
    'Do not return passages, long descriptions, instructions, options, prompts, explanations, or evidence.',
    'For every question group, return the inclusive startQuestionNumber and endQuestionNumber from the answer sheet numbering.',
    'For every question group, return one answers entry for every number in that inclusive range, all inside that single group.',
    'IELTS Reading usually has 40 answers. Audit the whole PDF and include all numbered answer slots from 1 through the final number.',
    'Keep titles short, for example "Section 1" and "Questions 1-7".',
    'Use confidence below 70 when any classification, range, or answer is uncertain.',
    `File name: ${fileName}`,
  ].join('\n\n')
}

const questionTypeSchema = z.enum([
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

const questionInteractionSchema = z.enum([
  'radio',
  'checkbox',
  'text',
  'textarea',
  'select',
  'drag_and_drop',
  'image_label',
])

const generatedAnswerSchema = z.object({
  number: z.number().int().positive(),
  answer: z.string().max(1000),
})

const generatedQuestionGroupSchema = z.object({
  title: z.string().max(maxAiGeneratedTitleLength),
  questionType: questionTypeSchema,
  interactionType: questionInteractionSchema,
  startQuestionNumber: z.number().int().positive(),
  endQuestionNumber: z.number().int().positive(),
  answers: z.array(generatedAnswerSchema),
})

export const readingPracticeImportSchema = z.object({
  title: z.string().min(2).max(maxDisplayTitleLength),
  description: z.string().max(1000),
  confidence: z.number().int().min(0).max(100),
  sections: z
    .array(
      z.object({
        title: z.string().min(1).max(maxDisplayTitleLength),
        questionGroups: z
          .array(
            z.object({
              title: z.string().max(maxDisplayTitleLength).default(''),
              questionType: questionTypeSchema,
              interactionType: questionInteractionSchema,
              startQuestionNumber: z.number().int().positive(),
              endQuestionNumber: z.number().int().positive(),
              answers: z.array(generatedAnswerSchema).default([]),
            }),
          )
          .default([]),
      }),
    )
    .min(1),
})

export type ReadingPracticeImport = z.infer<typeof readingPracticeImportSchema>

const generatedReadingPracticeImportSchema = readingPracticeImportSchema.extend(
  {
    title: z.string().min(2).max(maxAiGeneratedTitleLength),
    sections: z
      .array(
        z.object({
          title: z.string().min(1).max(maxAiGeneratedTitleLength),
          questionGroups: z.array(generatedQuestionGroupSchema),
        }),
      )
      .min(1),
  },
)

type GeneratedReadingPracticeImport = z.infer<
  typeof generatedReadingPracticeImportSchema
>

function buildPageText(pages: CreateReadingPracticeFromPdfInput['pages']) {
  return pages
    .filter((page) => page.extractedText.trim().length > 0)
    .sort((left, right) => left.pageNumber - right.pageNumber)
    .map((page) => `--- Page ${page.pageNumber} ---\n${page.extractedText}`)
    .join('\n\n')
}

export function buildListeningTranscriptContext(transcript: string) {
  return `--- Full IELTS Listening test transcript ---\n${transcript}`
}

function buildMessages(
  input: CreateReadingPracticeFromPdfInput,
  skill: PracticeSkill,
  listeningTranscript = '',
) {
  const pageText = buildPageText(input.pages)
  const messageParts: Array<TextPart | FilePart> = [
    {
      type: 'text',
      text: [
        buildImportTask(input.fileName, skill),
        pageText ? `Extracted page text:\n${pageText}` : '',
        skill === 'listening'
          ? buildListeningTranscriptContext(listeningTranscript)
          : '',
      ]
        .filter(Boolean)
        .join('\n\n'),
    },
  ]

  if (!pageText) {
    messageParts.push({
      type: 'file',
      data: new URL(input.fileUrl),
      filename: input.fileName,
      mediaType: 'application/pdf',
    })
  }

  return [
    {
      role: 'user',
      content: messageParts,
    },
  ] satisfies ModelMessage[]
}

function buildFileMessages(
  input: ReadingPracticePdfFileInput,
  skill: PracticeSkill,
) {
  return [
    {
      role: 'user',
      content: [
        {
          type: 'text',
          text: buildImportTask(input.fileName, skill),
        },
        {
          type: 'file',
          data: input.fileBytes,
          filename: input.fileName,
          mediaType: 'application/pdf',
        },
      ],
    },
  ] satisfies ModelMessage[]
}

function compactWhitespace(value: string) {
  return value.trim().replace(/\s+/g, ' ')
}

function toDisplayTitle(value: string, fallback: string) {
  const title = compactWhitespace(value)

  if (!title) {
    return fallback
  }

  if (title.length <= maxDisplayTitleLength) {
    return title
  }

  const questionRange = title.match(/Questions?\s+\d+(?:\s*[-.]\s*\d+)?/i)

  if (questionRange?.[0]) {
    return questionRange[0].replace(/\s*\.\s*/, '-')
  }

  return `${title.slice(0, maxDisplayTitleLength - 3).trimEnd()}...`
}

function toQuestionRangeTitle(start: number, end: number) {
  return start === end ? `Question ${start}` : `Questions ${start}-${end}`
}

function getTitleQuestionRange(title: string) {
  const match = compactWhitespace(title).match(
    /Questions?\s+(\d+)\s*(?:[-–—.]\s*(\d+))?/i,
  )
  if (!match?.[1]) return null

  const start = Number(match[1])
  const end = Number(match[2] ?? match[1])
  return {
    start: Math.min(start, end),
    end: Math.max(start, end),
  }
}

function normalizeGeneratedSections(
  sections: GeneratedReadingPracticeImport['sections'],
) {
  const normalizedSections: GeneratedReadingPracticeImport['sections'] = []
  const sectionsByTitle = new Map<string, number>()
  const groupsByRange = new Map<
    string,
    GeneratedReadingPracticeImport['sections'][number]['questionGroups'][number]
  >()

  for (const section of sections) {
    const sectionKey = compactWhitespace(section.title).toLowerCase()
    let sectionIndex = sectionsByTitle.get(sectionKey)
    if (sectionIndex === undefined) {
      sectionIndex = normalizedSections.length
      sectionsByTitle.set(sectionKey, sectionIndex)
      normalizedSections.push({ ...section, questionGroups: [] })
    }

    const targetSection = normalizedSections[sectionIndex]
    if (!targetSection) continue

    for (const group of section.questionGroups) {
      const titleRange = getTitleQuestionRange(group.title)
      const start =
        titleRange?.start ??
        Math.min(group.startQuestionNumber, group.endQuestionNumber)
      const end =
        titleRange?.end ??
        Math.max(group.startQuestionNumber, group.endQuestionNumber)
      const rangeKey = `${start}-${end}`
      const existingGroup = groupsByRange.get(rangeKey)

      if (!existingGroup) {
        const normalizedGroup = {
          ...group,
          title: toQuestionRangeTitle(start, end),
          startQuestionNumber: start,
          endQuestionNumber: end,
          answers: [...group.answers],
        }
        targetSection.questionGroups.push(normalizedGroup)
        groupsByRange.set(rangeKey, normalizedGroup)
        continue
      }

      if (
        existingGroup.questionType !== group.questionType ||
        existingGroup.interactionType !== group.interactionType
      ) {
        throw new Error(
          `AI returned conflicting question groups for Questions ${start}-${end}.`,
        )
      }

      const answersByNumber = new Map(
        existingGroup.answers.map((answer) => [answer.number, answer]),
      )
      for (const answer of group.answers) {
        const existingAnswer = answersByNumber.get(answer.number)
        if (
          existingAnswer &&
          compactWhitespace(existingAnswer.answer) !==
            compactWhitespace(answer.answer)
        ) {
          throw new Error(
            `AI returned conflicting answers for question ${answer.number}.`,
          )
        }
        answersByNumber.set(answer.number, answer)
      }
      existingGroup.answers = [...answersByNumber.values()].sort(
        (left, right) => left.number - right.number,
      )
    }
  }

  return normalizedSections.filter((section) => section.questionGroups.length)
}

function normalizePracticeImport(
  practice: GeneratedReadingPracticeImport,
  skill: PracticeSkill,
): ReadingPracticeImport {
  const normalizedSections = normalizeGeneratedSections(practice.sections)
  const normalizedPractice = readingPracticeImportSchema.parse({
    ...practice,
    title: toDisplayTitle(
      practice.title,
      skill === 'reading'
        ? 'IELTS Reading Practice'
        : 'IELTS Listening Practice',
    ),
    sections: normalizedSections.map((section, sectionIndex) => ({
      ...section,
      title: toDisplayTitle(section.title, `Section ${sectionIndex + 1}`),
      questionGroups: section.questionGroups.map((group) => ({
        ...group,
        title: toQuestionRangeTitle(
          group.startQuestionNumber,
          group.endQuestionNumber,
        ),
        startQuestionNumber: Math.min(
          group.startQuestionNumber,
          group.endQuestionNumber,
        ),
        endQuestionNumber: Math.max(
          group.startQuestionNumber,
          group.endQuestionNumber,
        ),
        answers: group.answers.map((answer) => ({
          ...answer,
          answer: answer.answer.trim(),
        })),
      })),
    })),
  })

  validateQuestionCoverage(normalizedPractice, skill)
  validateAnswerFormats(normalizedPractice)

  if (skill === 'listening') {
    if (normalizedPractice.sections.length !== 4) {
      throw new Error('AI did not detect exactly four IELTS Listening parts.')
    }
    if (
      normalizedPractice.sections.some((section) =>
        section.questionGroups.some((group) =>
          group.answers.some((answer) => !answer.answer.trim()),
        ),
      )
    ) {
      throw new Error(
        'AI did not produce a complete answer key from the Listening PDF and audio.',
      )
    }
  }

  return normalizedPractice
}

function validateAnswerFormats(practice: ReadingPracticeImport) {
  const allowedAnswers = {
    true_false_not_given: new Set(['TRUE', 'FALSE', 'NOT GIVEN']),
    yes_no_not_given: new Set(['YES', 'NO', 'NOT GIVEN']),
  } as const

  for (const section of practice.sections) {
    for (const group of section.questionGroups) {
      if (
        group.questionType !== 'true_false_not_given' &&
        group.questionType !== 'yes_no_not_given'
      ) {
        continue
      }

      for (const answer of group.answers) {
        const normalizedAnswer = compactWhitespace(answer.answer).toUpperCase()
        if (!allowedAnswers[group.questionType].has(normalizedAnswer)) {
          throw new Error(
            `AI returned "${answer.answer}" for ${group.questionType} question ${answer.number}.`,
          )
        }
      }
    }
  }
}

function validateQuestionCoverage(
  practice: ReadingPracticeImport,
  skill: PracticeSkill,
) {
  const seenNumbers = new Set<number>()

  for (const section of practice.sections) {
    for (const group of section.questionGroups) {
      for (
        let questionNumber = group.startQuestionNumber;
        questionNumber <= group.endQuestionNumber;
        questionNumber += 1
      ) {
        if (seenNumbers.has(questionNumber)) {
          throw new Error(
            `AI returned question ${questionNumber} in more than one group.`,
          )
        }
        seenNumbers.add(questionNumber)
      }

      const answerNumbers = new Set(
        group.answers.map((answer) => answer.number),
      )
      if (answerNumbers.size !== group.answers.length) {
        throw new Error(`AI returned duplicate answers in ${group.title}.`)
      }

      if (
        group.answers.some(
          (answer) =>
            answer.number < group.startQuestionNumber ||
            answer.number > group.endQuestionNumber,
        )
      ) {
        throw new Error(
          `AI returned an answer outside the range for ${group.title}.`,
        )
      }
      for (
        let questionNumber = group.startQuestionNumber;
        questionNumber <= group.endQuestionNumber;
        questionNumber += 1
      ) {
        if (!answerNumbers.has(questionNumber)) {
          throw new Error(
            `AI did not return an answer slot for question ${questionNumber}.`,
          )
        }
      }
    }
  }

  const missingNumbers = Array.from(
    { length: 40 },
    (_, index) => index + 1,
  ).filter((questionNumber) => !seenNumbers.has(questionNumber))

  if (missingNumbers.length > 0 || seenNumbers.size !== 40) {
    throw new Error(
      `AI did not detect all 40 IELTS ${skill === 'reading' ? 'Reading' : 'Listening'} answer slots. Missing: ${
        missingNumbers.join(', ') || 'none'
      }. Detected: ${seenNumbers.size}.`,
    )
  }
}

function countQuestions(practice: ReadingPracticeImport) {
  return practice.sections.reduce(
    (total, section) =>
      total +
      section.questionGroups.reduce(
        (sectionTotal, group) =>
          sectionTotal +
          group.endQuestionNumber -
          group.startQuestionNumber +
          1,
        0,
      ),
    0,
  )
}

function getErrorMeta(error: unknown) {
  if (error instanceof z.ZodError) {
    return {
      name: error.name,
      issues: error.issues.map((issue) => ({
        path: issue.path.join('.'),
        code: issue.code,
        message: issue.message,
      })),
    }
  }

  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
    }
  }

  return {
    message: String(error),
  }
}

async function generatePractice(
  messages: ModelMessage[],
  context: AiImportContext,
  skill: PracticeSkill,
) {
  const openRouter = getOpenRouter()
  const model =
    skill === 'reading'
      ? env.openRouterReadingImportModel
      : env.openRouterListeningImportModel
  const startedAt = performance.now()
  const hasPdfFile = messages.some(
    (message) =>
      Array.isArray(message.content) &&
      message.content.some((part) => part.type === 'file'),
  )
  const plugins = [
    ...(skill === 'reading' ? [{ id: 'response-healing' as const }] : []),
    ...(hasPdfFile
      ? [
          {
            id: 'file-parser' as const,
            pdf: { engine: 'cloudflare-ai' as const },
          },
        ]
      : []),
  ]

  logger.info(`AI ${skill} import started`, {
    model,
    source: context.source,
    fileName: context.fileName,
    fileSizeBytes: context.fileSizeBytes,
    pageCount: context.pageCount,
    extractedPageCount: context.extractedPageCount,
  })

  try {
    const result = await generateObject({
      model: openRouter.chat(model, {
        plugins,
        provider: {
          data_collection: 'deny',
          require_parameters: true,
          sort: 'throughput',
        },
        usage: {
          include: true,
        },
      }),
      schema: generatedReadingPracticeImportSchema,
      instructions:
        skill === 'reading'
          ? readingImportSystemPrompt
          : listeningImportSystemPrompt,
      temperature: 0.1,
      abortSignal: AbortSignal.timeout(skill === 'reading' ? 115_000 : 300_000),
      messages,
    })
    const practice = normalizePracticeImport(result.object, skill)

    logger.success(`AI ${skill} import completed`, {
      model,
      source: context.source,
      fileName: context.fileName,
      durationMs: Math.round(performance.now() - startedAt),
      confidence: practice.confidence,
      sections: practice.sections.length,
      questionGroups: practice.sections.reduce(
        (total, section) => total + section.questionGroups.length,
        0,
      ),
      questions: countQuestions(practice),
    })

    return {
      model,
      practice,
    }
  } catch (error) {
    logger.error(`AI ${skill} import failed`, {
      model,
      source: context.source,
      fileName: context.fileName,
      durationMs: Math.round(performance.now() - startedAt),
      error: getErrorMeta(error),
    })

    throw error
  }
}

export async function importReadingPracticeFromPdf(
  input: CreateReadingPracticeFromPdfInput,
) {
  return generatePractice(
    buildMessages(input, 'reading'),
    {
      source: 'pdf-url',
      fileName: input.fileName,
      pageCount: input.pageCount ?? input.pages.length,
      extractedPageCount: input.pages.filter(
        (page) => page.extractedText.trim().length > 0,
      ).length,
    },
    'reading',
  )
}

export function transcribeListeningPracticeAudio(
  audioSource: Parameters<typeof transcribeListeningAudio>[0],
) {
  return transcribeListeningAudio(audioSource)
}

export async function importListeningPracticeFromPdf(
  input: CreateReadingPracticeFromPdfInput,
  transcript: string,
) {
  const generated = await generatePractice(
    buildMessages(input, 'listening', transcript),
    {
      source: 'pdf-url',
      fileName: input.fileName,
      pageCount: input.pageCount ?? input.pages.length,
      extractedPageCount: input.pages.filter(
        (page) => page.extractedText.trim().length > 0,
      ).length,
    },
    'listening',
  )

  return generated
}

export async function importReadingPracticeFromPdfFile(
  input: ReadingPracticePdfFileInput,
) {
  return generatePractice(
    buildFileMessages(input, 'reading'),
    {
      source: 'file-upload',
      fileName: input.fileName,
      fileSizeBytes: input.fileBytes.byteLength,
    },
    'reading',
  )
}
