CREATE SCHEMA "karaoke";
--> statement-breakpoint
CREATE TABLE "karaoke"."artists" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "artists_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "karaoke"."situations" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(50) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "situations_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "karaoke"."song_situations" (
	"id" serial PRIMARY KEY NOT NULL,
	"song_id" integer NOT NULL,
	"situation_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "song_situations_song_id_situation_id_unique" UNIQUE("song_id","situation_id")
);
--> statement-breakpoint
CREATE TABLE "karaoke"."songs" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" varchar(255) NOT NULL,
	"artist_id" integer NOT NULL,
	"thumbnail" text,
	"difficulty" varchar(10) NOT NULL,
	"proficiency" varchar(10) NOT NULL,
	"has_sung" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "karaoke"."song_situations" ADD CONSTRAINT "song_situations_song_id_songs_id_fk" FOREIGN KEY ("song_id") REFERENCES "karaoke"."songs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "karaoke"."song_situations" ADD CONSTRAINT "song_situations_situation_id_situations_id_fk" FOREIGN KEY ("situation_id") REFERENCES "karaoke"."situations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "karaoke"."songs" ADD CONSTRAINT "songs_artist_id_artists_id_fk" FOREIGN KEY ("artist_id") REFERENCES "karaoke"."artists"("id") ON DELETE restrict ON UPDATE no action;