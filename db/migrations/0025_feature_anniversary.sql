CREATE SCHEMA "anniversary";
--> statement-breakpoint
CREATE TABLE "anniversary"."day_genre" (
	"id" serial PRIMARY KEY NOT NULL,
	"day_id" integer NOT NULL,
	"genre_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "anniversary"."day" (
	"id" serial PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "anniversary"."genre" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "genre_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "anniversary"."day_genre" ADD CONSTRAINT "day_genre_day_id_day_id_fk" FOREIGN KEY ("day_id") REFERENCES "anniversary"."day"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "anniversary"."day_genre" ADD CONSTRAINT "day_genre_genre_id_genre_id_fk" FOREIGN KEY ("genre_id") REFERENCES "anniversary"."genre"("id") ON DELETE no action ON UPDATE no action;