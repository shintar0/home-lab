ALTER TABLE "growth"."standard_growth_data" ALTER COLUMN "height_mean" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "growth"."standard_growth_data" ALTER COLUMN "height_sd" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "growth"."standard_growth_data" ALTER COLUMN "weight_mean" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "growth"."standard_growth_data" ALTER COLUMN "weight_sd" DROP NOT NULL;