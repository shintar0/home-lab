ALTER TABLE "money"."category_groups" DROP COLUMN "weight";--> statement-breakpoint
ALTER TABLE "money"."categories" ADD COLUMN "budget" integer;--> statement-breakpoint
ALTER TABLE "money"."categories" DROP COLUMN "weight";--> statement-breakpoint