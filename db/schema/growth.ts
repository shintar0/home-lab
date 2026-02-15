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
	height: doublePrecision("height").notNull(),
	weight: doublePrecision("weight").notNull(),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});
