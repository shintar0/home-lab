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

/**
 * 設定（schema: common, table: settings）
 * @property key - 設定キー（主キー）
 * @property value - 設定値
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Settings = typeof settings.$inferSelect;
