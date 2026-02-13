ALTER TABLE "recipe"."histories" ALTER COLUMN "menu_id" SET DATA TYPE integer;--> statement-breakpoint
ALTER TABLE "recipe"."histories" ADD CONSTRAINT "histories_menu_id_menus_id_fk" FOREIGN KEY ("menu_id") REFERENCES "recipe"."menus"("id") ON DELETE no action ON UPDATE no action;

-- 自動生成ファイルに追記
ALTER TABLE recipe.histories
ALTER COLUMN menu_id DROP DEFAULT;
