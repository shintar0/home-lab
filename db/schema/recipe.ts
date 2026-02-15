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

/**
 * メニュー（schema: recipe, table: menus）
 * @property id - メニューID（主キー）
 * @property name - メニュー名（ユニーク, Not Null）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Menus = typeof menus.$inferSelect;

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

/**
 * 履歴（schema: recipe, table: histories）
 * @property id - 履歴ID（主キー）
 * @property menu_id - メニューID（Not Null）
 * @property ate_date - 食事日（Not Null）
 * @property meal_type - 食事タイプ（Not Null）
 * @property note - 備考
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Histories = typeof histories.$inferSelect;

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

/**
 * 店舗（schema: recipe, table: stores）
 * @property id - 店舗ID（主キー）
 * @property name - 店舗名（ユニーク, Not Null）
 * @property address - 住所
 * @property latitude - 緯度
 * @property longitude - 経度
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Stores = typeof stores.$inferSelect;
