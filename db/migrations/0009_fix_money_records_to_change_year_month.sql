ALTER TABLE "money"."records" ADD COLUMN "year" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "money"."records" ADD COLUMN "month" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "money"."records" DROP COLUMN "evented_at";