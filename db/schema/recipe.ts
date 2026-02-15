import {
	date,
	doublePrecision,
	integer,
	pgSchema,
	serial,
	text,
	timestamp,
} from "drizzle-orm/pg-core";

// `recipe`スキーマのテーブル
export const recipeSchema = pgSchema("recipe");

// メニューテーブル
// updated_atはトリガーで自動更新する想定
export const menus = recipeSchema.table("menus", {
	id: serial("id").primaryKey(),
	name: text("name").notNull().unique(),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// 履歴テーブル
// updated_atはトリガーで自動更新する想定
export const histories = recipeSchema.table("histories", {
	id: serial("id").primaryKey(),
	menu_id: integer("menu_id")
		.references(() => menus.id)
		.notNull(),
	store_id: integer("store_id").references(() => stores.id),
	ate_date: date("ate_date").notNull(),
	meal_type: text("meal_type").notNull(),
	note: text("note"),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// 店舗テーブル
// updated_atはトリガーで自動更新する想定
export const stores = recipeSchema.table("stores", {
	id: serial("id").primaryKey(),
	name: text("name").notNull().unique(),
	address: text("address"),
	latitude: doublePrecision("latitude"),
	longitude: doublePrecision("longitude"),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});
