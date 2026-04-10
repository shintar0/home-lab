ALTER TABLE "recipe"."stores" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "recipe"."stores" CASCADE;--> statement-breakpoint
ALTER TABLE "recipe"."histories" DROP CONSTRAINT IF EXISTS "histories_store_id_stores_id_fk";
--> statement-breakpoint
ALTER TABLE "recipe"."histories" ALTER COLUMN "chain_id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "spot"."spots" ALTER COLUMN "chain_id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "recipe"."histories" DROP COLUMN "store_id";