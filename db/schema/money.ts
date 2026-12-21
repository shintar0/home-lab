import {
	integer,
	pgSchema,
	serial,
	text,
	timestamp,
} from "drizzle-orm/pg-core";

// money アプリ（別リポジトリ）が利用する schema。
// home-lab の drizzle-kit が誤って DROP しないよう定義だけ残す。
export const moneySchema = pgSchema("money");

// カテゴリグループテーブル
export const categoryGroups = moneySchema.table("category_groups", {
	id: serial("id").primaryKey(),
	name: text("name").notNull().unique(),
	type: text("type").notNull(), // e.g., 'income' or 'expense'
	color: text("color").notNull(), // e.g., '#FF5733'
	material_icon_name: text("material_icon_name").notNull(), // e.g., 'shopping_cart'
	enabled: integer("enabled").notNull().default(1), // 1: enabled, 0: disabled
	budget: integer("budget"), // 月間予算（null: 未設定）
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// カテゴリテーブル
export const categories = moneySchema.table("categories", {
	id: serial("id").primaryKey(),
	name: text("name").notNull(),
	group_id: integer("group_id")
		.references(() => categoryGroups.id)
		.notNull(),
	enabled: integer("enabled").notNull().default(1), // 1: enabled, 0: disabled
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// レコード
export const records = moneySchema.table("records", {
	id: serial("id").primaryKey(),
	category_id: integer("category_id")
		.references(() => categories.id)
		.notNull(),
	amount: integer("amount").notNull(),
	year: integer("year").notNull(),
	month: integer("month").notNull(),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// 月間メモ
export const monthlyMemos = moneySchema.table("monthly_memos", {
	id: serial("id").primaryKey(),
	year: integer("year").notNull(),
	month: integer("month").notNull(),
	memo: text("memo").notNull(),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// 資産
export const assets = moneySchema.table("assets", {
	id: serial("id").primaryKey(),
	year: integer("year").notNull(),
	month: integer("month").notNull(),
	cash: integer("cash").notNull(),
	investment: integer("investment").notNull(),
	points: integer("points").notNull(),
	// 1: ロック済み（編集不可）, 0: 未ロック
	locked: integer("locked").notNull().default(0),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// （品目がどのカテゴリに分類されるのか）テーブル
export const itemCategories = moneySchema.table("item_categories", {
	id: serial("id").primaryKey(),
	name: text("name").notNull().unique(),
	category_id: integer("category_id")
		.references(() => categories.id)
		.notNull(),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});
