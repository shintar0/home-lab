import {
	boolean,
	integer,
	pgSchema,
	serial,
	text,
	timestamp,
	unique,
	varchar,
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

	// 隠しブックマークフラグ（顔認証後のみ表示）
	hidden: boolean("hidden").notNull().default(false),

	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// ブックマークタグテーブル（タグ名はschema内でユニーク）
export const bookmarkTags = bookmarkSchema.table(
	"bookmark_tags",
	{
		id: serial("id").primaryKey(),
		name: varchar("name", { length: 50 }).notNull(),
		created_at: timestamp("created_at").notNull().defaultNow(),
		updated_at: timestamp("updated_at").notNull().defaultNow(),
	},
	(t) => [unique().on(t.name)],
);

// ブックマークとタグの中間テーブル
export const bookmarkBookmarkTags = bookmarkSchema.table(
	"bookmark_bookmark_tags",
	{
		id: serial("id").primaryKey(),
		// 紐付け先のブックマークID
		bookmark_id: integer("bookmark_id")
			.references(() => bookmarks.id, { onDelete: "cascade" })
			.notNull(),
		// 紐付けるタグID
		tag_id: integer("tag_id")
			.references(() => bookmarkTags.id, { onDelete: "cascade" })
			.notNull(),
		created_at: timestamp("created_at").notNull().defaultNow(),
		updated_at: timestamp("updated_at").notNull().defaultNow(),
	},
	(t) => [unique().on(t.bookmark_id, t.tag_id)],
);
