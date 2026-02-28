CREATE SCHEMA "spot";
--> statement-breakpoint
CREATE TABLE "spot"."spots" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"genre" text NOT NULL,
	"tags" text[],
	"lat" double precision,
	"lng" double precision,
	"address" text,
	"url" text,
	"memo" text,
	"visited" boolean DEFAULT false NOT NULL,
	"visited_date" date,
	"rating" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
