ALTER TABLE "golf"."holes" ADD COLUMN "yards" integer;--> statement-breakpoint
ALTER TABLE "golf"."scores" ADD COLUMN "tee_shot_club" text;--> statement-breakpoint
ALTER TABLE "golf"."scores" ADD COLUMN "tee_shot_direction" text;--> statement-breakpoint
ALTER TABLE "golf"."scores" ADD COLUMN "tee_shot_result" text;--> statement-breakpoint
ALTER TABLE "golf"."scores" ADD COLUMN "ob" integer;--> statement-breakpoint
ALTER TABLE "golf"."scores" ADD COLUMN "bunker" integer;--> statement-breakpoint
ALTER TABLE "golf"."scores" ADD COLUMN "penalty" integer;