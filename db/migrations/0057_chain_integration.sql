-- spot.spotsにchain_idを追加（チェーン店との紐付け）
ALTER TABLE "spot"."spots" ADD COLUMN "chain_id" integer;
--> statement-breakpoint
ALTER TABLE "spot"."spots" ADD CONSTRAINT "spots_chain_id_chain_stores_id_fk" FOREIGN KEY ("chain_id") REFERENCES "chain"."chain_stores"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint

-- recipe.historiesにchain_idを追加（store_idの移行先、データ移行後にdrizzleがstore_idを削除する）
ALTER TABLE "recipe"."histories" ADD COLUMN "chain_id" integer;
--> statement-breakpoint
ALTER TABLE "recipe"."histories" ADD CONSTRAINT "histories_chain_id_chain_stores_id_fk" FOREIGN KEY ("chain_id") REFERENCES "chain"."chain_stores"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint

-- recipe.storesのデータをchain.chain_storesに移行（名前が重複しない場合のみ）
INSERT INTO "chain"."chain_stores" ("name", "created_at", "updated_at")
SELECT "name", "created_at", "updated_at" FROM "recipe"."stores"
ON CONFLICT DO NOTHING;
--> statement-breakpoint

-- recipe.historiesのstore_idをchain_idに変換（store名でchain_storesと突き合わせ）
UPDATE "recipe"."histories" h
SET "chain_id" = cs."id"
FROM "recipe"."stores" rs
JOIN "chain"."chain_stores" cs ON cs."name" = rs."name"
WHERE h."store_id" = rs."id";