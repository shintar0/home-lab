import {
	boolean,
	integer,
	pgSchema,
	serial,
	text,
	timestamp,
	varchar,
} from "drizzle-orm/pg-core";

export const mangaSchema = pgSchema("manga");

/** 漫画メタデータテーブル（実ファイルはR2に保存） */
export const mangas = mangaSchema.table("mangas", {
	id: serial("id").primaryKey(),

	// 漫画タイトル
	title: varchar("title", { length: 255 }).notNull(),

	// R2上のフォルダパス（例: manga/12345/）
	r2_prefix: varchar("r2_prefix", { length: 512 }).notNull(),

	// 総ページ数
	page_count: integer("page_count").notNull(),

	// サムネイル画像のR2キー（省略可）
	thumbnail_key: text("thumbnail_key"),

	// 隠しフラグ（認証後のみ表示）
	hidden: boolean("hidden").notNull().default(false),

	// スーパーシークレットフラグ（専用暗証番号での認証後のみ表示）
	super_secret: boolean("super_secret").notNull().default(false),

	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});
