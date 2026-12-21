DROP TABLE "chain"."chain_chain_tags" CASCADE;--> statement-breakpoint
DROP TABLE "chain"."chain_stores" CASCADE;--> statement-breakpoint
DROP TABLE "chain"."chain_tags" CASCADE;--> statement-breakpoint
DROP TABLE "recipe"."histories" CASCADE;--> statement-breakpoint
DROP TABLE "recipe"."menus" CASCADE;--> statement-breakpoint
DROP TABLE "spot"."spots" CASCADE;--> statement-breakpoint
-- set_updated_at() トリガー関数は drizzle の snapshot 管理外なので CASCADE で schema ごと削除する
DROP SCHEMA "chain" CASCADE;--> statement-breakpoint
DROP SCHEMA "recipe" CASCADE;--> statement-breakpoint
DROP SCHEMA "spot" CASCADE;
