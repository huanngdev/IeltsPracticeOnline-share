CREATE TYPE "public"."practice_reading_module" AS ENUM('academic', 'general_training');--> statement-breakpoint
ALTER TABLE "practice" ADD COLUMN "reading_module" "practice_reading_module" DEFAULT 'academic' NOT NULL;--> statement-breakpoint
ALTER TABLE "practice_attempt" ADD COLUMN "result_snapshot" jsonb;