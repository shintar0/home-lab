import { pgSchema, text, timestamp } from "drizzle-orm/pg-core";

// `common`スキーマのテーブル
export const commonSchema = pgSchema("common");

// 設定テーブル
export const settings = commonSchema.table("settings", {
	key: text("key").primaryKey(),
	value: text("value"),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});
