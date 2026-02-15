ALTER TABLE "recipe"."histories" ADD COLUMN "ate_date" date NOT NULL;--> statement-breakpoint
ALTER TABLE "recipe"."histories" DROP COLUMN "ate_at";