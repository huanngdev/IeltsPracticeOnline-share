import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

import { user } from './auth'

export const practiceSkill = pgEnum('practice_skill', ['reading', 'listening'])
export const practiceReadingModule = pgEnum('practice_reading_module', [
  'academic',
  'general_training',
])
export const practiceStatus = pgEnum('practice_status', [
  'draft',
  'published',
  'archived',
])
export const practiceDifficulty = pgEnum('practice_difficulty', [
  'easy',
  'medium',
  'hard',
])
export const practiceMode = pgEnum('practice_mode', ['practice', 'exam'])
export const practiceAttemptStatus = pgEnum('practice_attempt_status', [
  'in_progress',
  'submitted',
  'expired',
])
export const practiceQuestionType = pgEnum('practice_question_type', [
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
export const practiceQuestionInteraction = pgEnum(
  'practice_question_interaction',
  [
    'radio',
    'checkbox',
    'text',
    'textarea',
    'select',
    'drag_and_drop',
    'image_label',
  ],
)

export const practice = pgTable(
  'practice',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    skill: practiceSkill('skill').notNull(),
    readingModule: practiceReadingModule('reading_module')
      .notNull()
      .default('academic'),
    difficulty: practiceDifficulty('difficulty').notNull().default('medium'),
    status: practiceStatus('status').notNull().default('draft'),
    isFree: boolean('is_free').notNull().default(true),
    priceVnd: integer('price_vnd').notNull().default(0),
    timerSeconds: integer('timer_seconds'),
    listeningAudioUploadThingKey: text('listening_audio_uploadthing_key'),
    listeningAudioUrl: text('listening_audio_url'),
    listeningAudioName: text('listening_audio_name'),
    listeningAudioDurationSeconds: integer('listening_audio_duration_seconds'),
    createdBy: text('created_by')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    index('practice_status_idx').on(table.status),
    index('practice_skill_idx').on(table.skill),
    index('practice_created_by_idx').on(table.createdBy),
  ],
)

export const practiceSection = pgTable(
  'practice_section',
  {
    id: text('id').primaryKey(),
    practiceId: text('practice_id')
      .notNull()
      .references(() => practice.id, { onDelete: 'cascade' }),
    order: integer('order').notNull(),
    title: text('title').notNull(),
    instructions: text('instructions').notNull().default(''),
    passageText: text('passage_text'),
    transcriptText: text('transcript_text'),
    audioUploadThingKey: text('audio_uploadthing_key'),
    audioUrl: text('audio_url'),
    audioName: text('audio_name'),
    audioDurationSeconds: integer('audio_duration_seconds'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (table) => [index('practice_section_practice_id_idx').on(table.practiceId)],
)

export const practiceQuestionGroup = pgTable(
  'practice_question_group',
  {
    id: text('id').primaryKey(),
    sectionId: text('section_id')
      .notNull()
      .references(() => practiceSection.id, { onDelete: 'cascade' }),
    order: integer('order').notNull(),
    title: text('title').notNull().default(''),
    instructions: text('instructions').notNull().default(''),
    startQuestionNumber: integer('start_question_number'),
    endQuestionNumber: integer('end_question_number'),
    questionType: practiceQuestionType('question_type').notNull(),
    interactionType: practiceQuestionInteraction('interaction_type')
      .notNull()
      .default('text'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    index('practice_question_group_section_id_idx').on(table.sectionId),
  ],
)

export const practiceQuestion = pgTable(
  'practice_question',
  {
    id: text('id').primaryKey(),
    groupId: text('group_id')
      .notNull()
      .references(() => practiceQuestionGroup.id, { onDelete: 'cascade' }),
    order: integer('order').notNull(),
    prompt: text('prompt').notNull(),
    options: jsonb('options'),
    answerInputConfig: jsonb('answer_input_config'),
    answerKey: jsonb('answer_key'),
    acceptedAlternates: jsonb('accepted_alternates'),
    points: integer('points').notNull().default(1),
    answerLocation: text('answer_location'),
    evidenceQuote: text('evidence_quote'),
    explanation: text('explanation'),
    commonMistake: text('common_mistake'),
    teacherTip: text('teacher_tip'),
    difficultyNote: text('difficulty_note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (table) => [index('practice_question_group_id_idx').on(table.groupId)],
)

export const practiceAttempt = pgTable(
  'practice_attempt',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    practiceId: text('practice_id')
      .notNull()
      .references(() => practice.id, { onDelete: 'cascade' }),
    mode: practiceMode('mode').notNull(),
    status: practiceAttemptStatus('status').notNull().default('in_progress'),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    rawScore: integer('raw_score'),
    bandScore: text('band_score'),
    durationSeconds: integer('duration_seconds'),
    resultSnapshot: jsonb('result_snapshot'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    index('practice_attempt_user_id_idx').on(table.userId),
    index('practice_attempt_practice_id_idx').on(table.practiceId),
    index('practice_attempt_practice_status_started_idx').on(
      table.practiceId,
      table.status,
      table.startedAt,
    ),
    uniqueIndex('practice_attempt_active_user_practice_idx')
      .on(table.userId, table.practiceId)
      .where(sql`${table.status} = 'in_progress'`),
  ],
)

export const practiceAnswer = pgTable(
  'practice_answer',
  {
    id: text('id').primaryKey(),
    attemptId: text('attempt_id')
      .notNull()
      .references(() => practiceAttempt.id, { onDelete: 'cascade' }),
    questionId: text('question_id')
      .notNull()
      .references(() => practiceQuestion.id, { onDelete: 'cascade' }),
    response: jsonb('response'),
    isCorrect: boolean('is_correct'),
    pointsAwarded: integer('points_awarded'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    index('practice_answer_attempt_id_idx').on(table.attemptId),
    index('practice_answer_question_id_idx').on(table.questionId),
    uniqueIndex('practice_answer_attempt_question_idx').on(
      table.attemptId,
      table.questionId,
    ),
  ],
)

export const practicePdfAsset = pgTable(
  'practice_pdf_asset',
  {
    id: text('id').primaryKey(),
    practiceId: text('practice_id')
      .notNull()
      .references(() => practice.id, { onDelete: 'cascade' }),
    uploadThingKey: text('uploadthing_key'),
    fileUrl: text('file_url').notNull(),
    fileName: text('file_name').notNull(),
    pageCount: integer('page_count'),
    processingStatus: text('processing_status').notNull().default('pending'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (table) => [index('practice_pdf_asset_practice_id_idx').on(table.practiceId)],
)

export const practicePdfPage = pgTable(
  'practice_pdf_page',
  {
    id: text('id').primaryKey(),
    assetId: text('asset_id')
      .notNull()
      .references(() => practicePdfAsset.id, { onDelete: 'cascade' }),
    pageNumber: integer('page_number').notNull(),
    previewImageUrl: text('preview_image_url'),
    extractedText: text('extracted_text').notNull().default(''),
    width: integer('width'),
    height: integer('height'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (table) => [index('practice_pdf_page_asset_id_idx').on(table.assetId)],
)

export const practiceAiImport = pgTable(
  'practice_ai_import',
  {
    id: text('id').primaryKey(),
    practiceId: text('practice_id')
      .notNull()
      .references(() => practice.id, { onDelete: 'cascade' }),
    model: text('model').notNull(),
    status: text('status').notNull().default('completed'),
    confidence: integer('confidence').notNull().default(0),
    rawOutput: jsonb('raw_output').notNull(),
    errorMessage: text('error_message'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (table) => [index('practice_ai_import_practice_id_idx').on(table.practiceId)],
)

export const practiceAnswerLocation = pgTable(
  'practice_answer_location',
  {
    id: text('id').primaryKey(),
    questionId: text('question_id')
      .notNull()
      .references(() => practiceQuestion.id, { onDelete: 'cascade' }),
    pageNumber: integer('page_number'),
    selectedQuote: text('selected_quote'),
    boundingBoxes: jsonb('bounding_boxes'),
    note: text('note').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    index('practice_answer_location_question_id_idx').on(table.questionId),
  ],
)

export type Practice = typeof practice.$inferSelect
export type NewPractice = typeof practice.$inferInsert
export type PracticeSection = typeof practiceSection.$inferSelect
export type NewPracticeSection = typeof practiceSection.$inferInsert
export type PracticeQuestionGroup = typeof practiceQuestionGroup.$inferSelect
export type NewPracticeQuestionGroup = typeof practiceQuestionGroup.$inferInsert
export type PracticeQuestion = typeof practiceQuestion.$inferSelect
export type NewPracticeQuestion = typeof practiceQuestion.$inferInsert
export type PracticeAttempt = typeof practiceAttempt.$inferSelect
export type NewPracticeAttempt = typeof practiceAttempt.$inferInsert
export type PracticeAnswer = typeof practiceAnswer.$inferSelect
export type NewPracticeAnswer = typeof practiceAnswer.$inferInsert
export type PracticePdfAsset = typeof practicePdfAsset.$inferSelect
export type NewPracticePdfAsset = typeof practicePdfAsset.$inferInsert
export type PracticePdfPage = typeof practicePdfPage.$inferSelect
export type NewPracticePdfPage = typeof practicePdfPage.$inferInsert
export type PracticeAiImport = typeof practiceAiImport.$inferSelect
export type NewPracticeAiImport = typeof practiceAiImport.$inferInsert
export type PracticeAnswerLocation = typeof practiceAnswerLocation.$inferSelect
export type NewPracticeAnswerLocation =
  typeof practiceAnswerLocation.$inferInsert
