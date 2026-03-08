ALTER TABLE "mahjong"."match_players" ADD COLUMN "chip" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "mahjong"."game_scores" DROP COLUMN "chip";