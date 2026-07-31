ALTER TABLE "practice" ADD COLUMN "listening_audio_uploadthing_key" text;--> statement-breakpoint
ALTER TABLE "practice" ADD COLUMN "listening_audio_url" text;--> statement-breakpoint
ALTER TABLE "practice" ADD COLUMN "listening_audio_name" text;--> statement-breakpoint
ALTER TABLE "practice" ADD COLUMN "listening_audio_duration_seconds" integer;--> statement-breakpoint
UPDATE "practice" AS target
SET
	"listening_audio_uploadthing_key" = source."audio_uploadthing_key",
	"listening_audio_url" = source."audio_url",
	"listening_audio_name" = source."audio_name",
	"listening_audio_duration_seconds" = source."audio_duration_seconds"
FROM (
	SELECT DISTINCT ON ("practice_id")
		"practice_id", "audio_uploadthing_key", "audio_url", "audio_name",
		"audio_duration_seconds"
	FROM "practice_section"
	WHERE "audio_uploadthing_key" IS NOT NULL
	ORDER BY "practice_id", "order"
) AS source
WHERE target."id" = source."practice_id";
