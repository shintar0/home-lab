CREATE SCHEMA "mahjong";
--> statement-breakpoint
CREATE TABLE "mahjong"."game_scores" (
	"id" serial PRIMARY KEY NOT NULL,
	"game_id" integer NOT NULL,
	"player_id" integer NOT NULL,
	"score" integer NOT NULL,
	"chip" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mahjong"."games" (
	"id" serial PRIMARY KEY NOT NULL,
	"match_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mahjong"."match_players" (
	"id" serial PRIMARY KEY NOT NULL,
	"match_id" integer NOT NULL,
	"player_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mahjong"."matches" (
	"id" serial PRIMARY KEY NOT NULL,
	"played_at" timestamp NOT NULL,
	"name" text,
	"location" text,
	"match_type" integer DEFAULT 4 NOT NULL,
	"game_fee" integer DEFAULT 0 NOT NULL,
	"fly_threshold" integer DEFAULT 0 NOT NULL,
	"rate" integer DEFAULT 50 NOT NULL,
	"chip_rate" integer DEFAULT 100 NOT NULL,
	"uma_type" text DEFAULT '10-20' NOT NULL,
	"bottom_uma" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mahjong"."players" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"color" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "players_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "movie"."movie_thumbnails" ALTER COLUMN "crop_position" SET DEFAULT 'pillarbox';--> statement-breakpoint
ALTER TABLE "mahjong"."game_scores" ADD CONSTRAINT "game_scores_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "mahjong"."games"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mahjong"."game_scores" ADD CONSTRAINT "game_scores_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "mahjong"."players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mahjong"."games" ADD CONSTRAINT "games_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "mahjong"."matches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mahjong"."match_players" ADD CONSTRAINT "match_players_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "mahjong"."matches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mahjong"."match_players" ADD CONSTRAINT "match_players_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "mahjong"."players"("id") ON DELETE no action ON UPDATE no action;