CREATE TABLE "practice_ai_import" (
	"id" text PRIMARY KEY NOT NULL,
	"practice_id" text NOT NULL,
	"model" text NOT NULL,
	"status" text DEFAULT 'completed' NOT NULL,
	"confidence" integer DEFAULT 0 NOT NULL,
	"raw_output" jsonb NOT NULL,
	"error_message" text,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "practice_answer_location" (
	"id" text PRIMARY KEY NOT NULL,
	"question_id" text NOT NULL,
	"page_number" integer,
	"selected_quote" text,
	"bounding_boxes" jsonb,
	"note" text DEFAULT '' NOT NULL,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "practice_pdf_asset" (
	"id" text PRIMARY KEY NOT NULL,
	"practice_id" text NOT NULL,
	"uploadthing_key" text,
	"file_url" text NOT NULL,
	"file_name" text NOT NULL,
	"page_count" integer,
	"processing_status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "practice_pdf_page" (
	"id" text PRIMARY KEY NOT NULL,
	"asset_id" text NOT NULL,
	"page_number" integer NOT NULL,
	"preview_image_url" text,
	"extracted_text" text DEFAULT '' NOT NULL,
	"width" integer,
	"height" integer,
	"created_at" timestamp NOT NULL,
	"updated_at" timestamp NOT NULL
);
--> statement-breakpoint
ALTER TABLE "practice_ai_import" ADD CONSTRAINT "practice_ai_import_practice_id_practice_id_fk" FOREIGN KEY ("practice_id") REFERENCES "public"."practice"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practice_answer_location" ADD CONSTRAINT "practice_answer_location_question_id_practice_question_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."practice_question"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practice_pdf_asset" ADD CONSTRAINT "practice_pdf_asset_practice_id_practice_id_fk" FOREIGN KEY ("practice_id") REFERENCES "public"."practice"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practice_pdf_page" ADD CONSTRAINT "practice_pdf_page_asset_id_practice_pdf_asset_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."practice_pdf_asset"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "practice_ai_import_practice_id_idx" ON "practice_ai_import" USING btree ("practice_id");--> statement-breakpoint
CREATE INDEX "practice_answer_location_question_id_idx" ON "practice_answer_location" USING btree ("question_id");--> statement-breakpoint
CREATE INDEX "practice_pdf_asset_practice_id_idx" ON "practice_pdf_asset" USING btree ("practice_id");--> statement-breakpoint
CREATE INDEX "practice_pdf_page_asset_id_idx" ON "practice_pdf_page" USING btree ("asset_id");