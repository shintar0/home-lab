import { pgSchema, serial, text, timestamp } from "drizzle-orm/pg-core";

// `common`スキーマのテーブル
export const commonSchema = pgSchema("common");

// 設定テーブル
// updated_atはトリガーで自動更新する想定
export const settings = commonSchema.table("settings", {
	id: serial("id").primaryKey(),
	key: text("key").notNull().unique(),
	value: text("value"),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

/**
 * 設定（schema: common, table: settings）
 * @property id - 設定ID（主キー）
 * @property key - 設定キー（ユニーク, Not Null）
 * @property value - 設定値
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Settings = typeof settings.$inferSelect;
