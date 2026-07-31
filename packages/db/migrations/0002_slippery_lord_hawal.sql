CREATE TYPE "public"."practice_attempt_status" AS ENUM('in_progress', 'submitted', 'expired');--> statement-breakpoint
CREATE TYPE "public"."practice_difficulty" AS ENUM('easy', 'medium', 'hard');--> statement-breakpoint
CREATE TYPE "public"."practice_mode" AS ENUM('practice', 'exam');--> statement-breakpoint
CREATE TYPE "public"."practice_skill" AS ENUM('reading', 'listening');--> statement-breakpoint
CREATE TYPE "public"."practice_status" AS ENUM('draft', 'published', 'archived');--> statement-breakpoint
ALTER TYPE "public"."user_role" ADD VALUE 'teacher' BEFORE 'admin';--> statement-breakpoint
CREATE TABLE "practice" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"skill" "practice_skill" NOT NULL,
	"difficulty" "practice_difficulty" DEFAULT 'medium' NOT NULL,
	"status" "practice_status" DEFAULT 'draft' NOT NULL,
	"is_free" boolean DEFAULT true NOT NULL,
	"price_vnd" integer DEFAULT 0 NOT NULL,
	"timer_seconds" integer,
	"created_by" text NOT NULL,
	"published_at" timestamp,
	"archived_at" timestamp,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "practice_answer" (
	"id" text PRIMARY KEY NOT NULL,
	"attempt_id" text NOT NULL,
	"question_id" text NOT NULL,
	"response" jsonb,
	"is_correct" boolean,
	"points_awarded" integer,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "practice_attempt" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"practice_id" text NOT NULL,
	"mode" "practice_mode" NOT NULL,
	"status" "practice_attempt_status" DEFAULT 'in_progress' NOT NULL,
	"started_at" timestamp NOT NULL,
	"submitted_at" timestamp,
	"raw_score" integer,
	"band_score" text,
	"duration_seconds" integer,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "practice_question" (
	"id" text PRIMARY KEY NOT NULL,
	"group_id" text NOT NULL,
	"order" integer NOT NULL,
	"prompt" text NOT NULL,
	"options" jsonb,
	"answer_input_config" jsonb,
	"answer_key" jsonb,
	"accepted_alternates" jsonb,
	"points" integer DEFAULT 1 NOT NULL,
	"answer_location" text,
	"evidence_quote" text,
	"explanation" text,
	"common_mistake" text,
	"teacher_tip" text,
	"difficulty_note" text,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "practice_question_group" (
	"id" text PRIMARY KEY NOT NULL,
	"section_id" text NOT NULL,
	"order" integer NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"instructions" text DEFAULT '' NOT NULL,
	"question_type" text NOT NULL,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "practice_section" (
	"id" text PRIMARY KEY NOT NULL,
	"practice_id" text NOT NULL,
	"order" integer NOT NULL,
	"title" text NOT NULL,
	"instructions" text DEFAULT '' NOT NULL,
	"passage_text" text,
	"transcript_text" text,
	"audio_uploadthing_key" text,
	"audio_url" text,
	"audio_name" text,
	"audio_duration_seconds" integer,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
ALTER TABLE "practice" ADD CONSTRAINT "practice_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practice_answer" ADD CONSTRAINT "practice_answer_attempt_id_practice_attempt_id_fk" FOREIGN KEY ("attempt_id") REFERENCES "public"."practice_attempt"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practice_answer" ADD CONSTRAINT "practice_answer_question_id_practice_question_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."practice_question"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practice_attempt" ADD CONSTRAINT "practice_attempt_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practice_attempt" ADD CONSTRAINT "practice_attempt_practice_id_practice_id_fk" FOREIGN KEY ("practice_id") REFERENCES "public"."practice"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practice_question" ADD CONSTRAINT "practice_question_group_id_practice_question_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."practice_question_group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practice_question_group" ADD CONSTRAINT "practice_question_group_section_id_practice_section_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."practice_section"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practice_section" ADD CONSTRAINT "practice_section_practice_id_practice_id_fk" FOREIGN KEY ("practice_id") REFERENCES "public"."practice"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "practice_status_idx" ON "practice" USING btree ("status");--> statement-breakpoint
CREATE INDEX "practice_skill_idx" ON "practice" USING btree ("skill");--> statement-breakpoint
CREATE INDEX "practice_created_by_idx" ON "practice" USING btree ("created_by");--> statement-breakpoint
CREATE INDEX "practice_answer_attempt_id_idx" ON "practice_answer" USING btree ("attempt_id");--> statement-breakpoint
CREATE INDEX "practice_answer_question_id_idx" ON "practice_answer" USING btree ("question_id");--> statement-breakpoint
CREATE INDEX "practice_attempt_user_id_idx" ON "practice_attempt" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "practice_attempt_practice_id_idx" ON "practice_attempt" USING btree ("practice_id");--> statement-breakpoint
CREATE INDEX "practice_question_group_id_idx" ON "practice_question" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "practice_question_group_section_id_idx" ON "practice_question_group" USING btree ("section_id");--> statement-breakpoint
CREATE INDEX "practice_section_practice_id_idx" ON "practice_section" USING btree ("practice_id");