DROP TABLE "authentication"."auth_challenges" CASCADE;--> statement-breakpoint
DROP TABLE "authentication"."passkeys" CASCADE;--> statement-breakpoint
DROP TABLE "common"."settings" CASCADE;--> statement-breakpoint
DROP TABLE "movie"."movie_tags" CASCADE;--> statement-breakpoint
DROP TABLE "movie"."tags" CASCADE;--> statement-breakpoint
DROP TABLE "movie"."movie_thumbnails" CASCADE;--> statement-breakpoint
DROP TABLE "movie"."movies" CASCADE;--> statement-breakpoint
-- set_updated_at() トリガー関数は drizzle の snapshot 管理外なので CASCADE で schema ごと削除する
DROP SCHEMA "authentication" CASCADE;--> statement-breakpoint
DROP SCHEMA "common" CASCADE;--> statement-breakpoint
DROP SCHEMA "movie" CASCADE;
