ALTER TABLE "practice_attempt" ADD COLUMN "expires_at" timestamp;--> statement-breakpoint
UPDATE "practice_attempt"
SET
	"status" = 'expired',
	"submitted_at" = COALESCE("submitted_at", CURRENT_TIMESTAMP),
	"duration_seconds" = COALESCE(
		"duration_seconds",
		GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - "started_at")))::integer)
	),
	"updated_at" = CURRENT_TIMESTAMP
WHERE "status" = 'in_progress';--> statement-breakpoint
DELETE FROM "practice_answer"
WHERE "id" IN (
	SELECT "id"
	FROM (
		SELECT
			"id",
			ROW_NUMBER() OVER (
				PARTITION BY "attempt_id", "question_id"
				ORDER BY "updated_at" DESC, "id" DESC
			) AS "duplicate_number"
		FROM "practice_answer"
	) AS "ranked_answers"
	WHERE "duplicate_number" > 1
);--> statement-breakpoint
CREATE UNIQUE INDEX "practice_answer_attempt_question_idx" ON "practice_answer" USING btree ("attempt_id","question_id");--> statement-breakpoint
CREATE UNIQUE INDEX "practice_attempt_active_user_practice_idx" ON "practice_attempt" USING btree ("user_id","practice_id") WHERE "practice_attempt"."status" = 'in_progress';
