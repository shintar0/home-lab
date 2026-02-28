CREATE SCHEMA "manga";
--> statement-breakpoint
CREATE SCHEMA "movie";
--> statement-breakpoint
CREATE TABLE "manga"."mangas" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" varchar(255) NOT NULL,
	"r2_prefix" varchar(512) NOT NULL,
	"page_count" integer NOT NULL,
	"thumbnail_key" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "movie"."movies" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" varchar(255) NOT NULL,
	"r2_key" varchar(512) NOT NULL,
	"duration_sec" integer,
	"thumbnail_key" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
