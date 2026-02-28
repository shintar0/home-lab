import {
	boolean,
	pgSchema,
	serial,
	text,
	timestamp,
} from "drizzle-orm/pg-core";

export const bookmarkSchema = pgSchema("bookmark");

// ブックマーク（リンク保存）テーブル
export const bookmarks = bookmarkSchema.table("bookmarks", {
	id: serial("id").primaryKey(),

	// 保存したURL（必須）
	url: text("url").notNull(),

	// OGPなどから自動取得するタイトル（編集可）
	title: text("title"),

	// OGPから自動取得するサムネイル画像URL
	thumbnail_url: text("thumbnail_url"),

	// 任意タグ（複数可）
	tags: text("tags").array(),

	// 隠しブックマークフラグ（顔認証後のみ表示）
	hidden: boolean("hidden").notNull().default(false),

	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});
