ALTER TABLE "anniversary"."day" ADD COLUMN "end_date" date;--> statement-breakpoint
ALTER TABLE "anniversary"."day" ADD COLUMN "repeat_type" text;--> statement-breakpoint
ALTER TABLE "anniversary"."day" ADD COLUMN "event_type" text DEFAULT 'anniversary' NOT NULL;--> statement-breakpoint
ALTER TABLE "anniversary"."day" ADD COLUMN "memo" text;