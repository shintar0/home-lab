import {
	date,
	integer,
	pgSchema,
	serial,
	text,
	timestamp,
} from "drizzle-orm/pg-core";
import { chainStores } from "./chain.js";

// `recipe`スキーマのテーブル
export const recipeSchema = pgSchema("recipe");

// メニューテーブル
export const menus = recipeSchema.table("menus", {
	id: serial("id").primaryKey(),
	name: text("name").notNull().unique(),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// 履歴テーブル
export const histories = recipeSchema.table("histories", {
	id: serial("id").primaryKey(),
	menu_id: integer("menu_id")
		.references(() => menus.id)
		.notNull(),
	// チェーン店との紐付け（store_idから移行）
	chain_id: integer("chain_id").references(() => chainStores.id, {
		onDelete: "set null",
	}),
	ate_date: date("ate_date").notNull(),
	meal_type: text("meal_type").notNull(),
	note: text("note"),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});
