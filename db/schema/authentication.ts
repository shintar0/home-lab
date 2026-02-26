import { bigint, pgSchema, serial, text, timestamp } from "drizzle-orm/pg-core";

export const authenticationSchema = pgSchema("authentication");

// WebAuthn パスキーの公開鍵・カウンターを保持するテーブル
// 個人用アプリのため単一ユーザーを想定
export const passkeys = authenticationSchema.table("passkeys", {
	id: serial("id").primaryKey(),
	// WebAuthn Credential ID（base64url）
	credential_id: text("credential_id").notNull().unique(),
	// 公開鍵（base64 エンコード）
	public_key: text("public_key").notNull(),
	// リプレイ攻撃防止のためのカウンター
	counter: bigint("counter", { mode: "number" }).notNull().default(0),
	// デバイスの識別名（例: "iPhone 15"）
	name: text("name").notNull().default("デバイス"),
	created_at: timestamp("created_at").notNull().defaultNow(),
});
