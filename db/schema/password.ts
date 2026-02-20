import { pgSchema, serial, text, timestamp } from "drizzle-orm/pg-core";

export const passwordSchema = pgSchema("password");

// パスワードエントリテーブル
// credential の各フィールドは loginType によって使い分ける
// updated_at はトリガーで自動更新する想定
export const entries = passwordSchema.table("entries", {
	id: serial("id").primaryKey(),

	// サービス情報
	service_name: text("service_name").notNull(),
	url: text("url"),

	// ログイン方式: 'id_pw' | 'social' | 'other'
	login_type: text("login_type").notNull(),

	// ID/PW 方式用
	login_id: text("login_id"),
	// パスワードは暗号化して保存する（AES-256 等）
	password: text("password"),

	// ソーシャルログイン方式用
	provider: text("provider"), // 'google' | 'apple' | 'github' | ...
	linked_account: text("linked_account"),

	// その他方式用
	description: text("description"),

	// 共通
	memo: text("memo"),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});
