ALTER TABLE "manga"."mangas" ADD COLUMN "hidden" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "movie"."movies" ADD COLUMN "hidden" boolean DEFAULT false NOT NULL;