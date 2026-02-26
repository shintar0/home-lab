ALTER TABLE "money"."categories" ADD COLUMN "weight" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "money"."category_groups" ADD COLUMN "weight" integer DEFAULT 0 NOT NULL;