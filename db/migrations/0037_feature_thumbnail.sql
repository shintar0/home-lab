CREATE TABLE "manga"."manga_thumbnails" (
	"id" serial PRIMARY KEY NOT NULL,
	"manga_id" integer NOT NULL,
	"thumbnail" text NOT NULL,
	"source_page" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "manga_thumbnails_manga_id_unique" UNIQUE("manga_id")
);
--> statement-breakpoint
CREATE TABLE "movie"."movie_thumbnails" (
	"id" serial PRIMARY KEY NOT NULL,
	"movie_id" integer NOT NULL,
	"thumbnail" text NOT NULL,
	"source_sec" real NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "movie_thumbnails_movie_id_unique" UNIQUE("movie_id")
);
--> statement-breakpoint
ALTER TABLE "manga"."manga_thumbnails" ADD CONSTRAINT "manga_thumbnails_manga_id_mangas_id_fk" FOREIGN KEY ("manga_id") REFERENCES "manga"."mangas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "movie"."movie_thumbnails" ADD CONSTRAINT "movie_thumbnails_movie_id_movies_id_fk" FOREIGN KEY ("movie_id") REFERENCES "movie"."movies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manga"."mangas" DROP COLUMN "thumbnail_key";--> statement-breakpoint
ALTER TABLE "movie"."movies" DROP COLUMN "thumbnail_key";