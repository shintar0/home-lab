import {
	doublePrecision,
	integer,
	pgSchema,
	serial,
	text,
	timestamp,
} from "drizzle-orm/pg-core";

// `growth`スキーマのテーブル
export const growthSchema = pgSchema("growth");

// 子供テーブル
export const children = growthSchema.table("children", {
	id: serial("id").primaryKey(),
	name: text("name").notNull(),
	birth_date: timestamp("birth_date").notNull(),
	sex: text("sex").notNull(), // e. g., 'male', 'female'
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// 記録テーブル
export const records = growthSchema.table("records", {
	id: serial("id").primaryKey(),
	child_id: integer("child_id")
		.references(() => children.id)
		.notNull(),
	record_date: timestamp("record_date").notNull(),
	height: doublePrecision("height"),
	weight: doublePrecision("weight"),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// 標準発育値テーブル（グラフの平均・標準偏差帯表示用）
export const standardGrowthData = growthSchema.table("standard_growth_data", {
	id: serial("id").primaryKey(),
	sex: text("sex").notNull(), // 'male' | 'female'
	age_months: integer("age_months").notNull(), // 月齢（0〜）
	// データソースによって一部の月齢で欠損がある場合を考慮してnullable
	height_mean: doublePrecision("height_mean"),
	height_sd: doublePrecision("height_sd"),
	weight_mean: doublePrecision("weight_mean"),
	weight_sd: doublePrecision("weight_sd"),
});
