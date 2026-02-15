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

/**
 * 子供（schema: growth, table: children）
 * @property id - 子供ID（主キー）
 * @property name - 名前（Not Null）
 * @property birth_date - 生年月日（Not Null）
 * @property sex - 性別（Not Null）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Children = typeof children.$inferSelect;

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

/**
 * 記録（schema: growth, table: records）
 * @property id - 記録ID（主キー）
 * @property child_id - 子供ID（Not Null）
 * @property record_date - 記録日（Not Null）
 * @property height - 身長（Not Null）
 * @property weight - 体重（Not Null）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Records = typeof records.$inferSelect;
