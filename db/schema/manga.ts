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

export const mangaSchema = pgSchema("manga");

/** 作者テーブル */
export const mangaAuthors = mangaSchema.table("authors", {
	id: serial("id").primaryKey(),
	// 作者名
	name: varchar("name", { length: 255 }).notNull(),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

/** サークルテーブル */
export const mangaCircles = mangaSchema.table("circles", {
	id: serial("id").primaryKey(),
	// サークル名
	name: varchar("name", { length: 255 }).notNull(),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

/** 単行本テーブル */
export const mangaBooks = mangaSchema.table("books", {
	id: serial("id").primaryKey(),
	// 単行本名
	name: varchar("name", { length: 255 }).notNull(),
	// 紐付ける作者ID（省略可）
	author_id: integer("author_id").references(() => mangaAuthors.id, {
		onDelete: "set null",
	}),
	// 紐付けるサークルID（省略可）
	circle_id: integer("circle_id").references(() => mangaCircles.id, {
		onDelete: "set null",
	}),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

/** 漫画メタデータテーブル（実ファイルはR2に保存） */
export const mangas = mangaSchema.table("mangas", {
	id: serial("id").primaryKey(),

	// 漫画タイトル
	title: varchar("title", { length: 255 }).notNull(),

	// R2上のフォルダパス（例: manga/12345/）
	r2_prefix: varchar("r2_prefix", { length: 512 }).notNull(),

	// 総ページ数
	page_count: integer("page_count").notNull(),

	// 隠しフラグ（認証後のみ表示）
	hidden: boolean("hidden").notNull().default(false),

	// スーパーシークレットフラグ（専用暗証番号での認証後のみ表示）
	super_secret: boolean("super_secret").notNull().default(false),

	// 紐付ける作者ID（省略可）
	author_id: integer("author_id").references(() => mangaAuthors.id, {
		onDelete: "set null",
	}),
	// 紐付けるサークルID（省略可）
	circle_id: integer("circle_id").references(() => mangaCircles.id, {
		onDelete: "set null",
	}),
	// 紐付ける単行本ID（省略可）
	book_id: integer("book_id").references(() => mangaBooks.id, {
		onDelete: "set null",
	}),

	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

/** 単行本表紙テーブル（base64 WebP 画像をDBに直接保存） */
export const mangaBookThumbnails = mangaSchema.table("book_thumbnails", {
	id: serial("id").primaryKey(),

	// 紐付け先の単行本ID（1単行本につき1表紙）
	book_id: integer("book_id")
		.references(() => mangaBooks.id, { onDelete: "cascade" })
		.notNull()
		.unique(),

	// base64エンコードされた画像
	thumbnail: text("thumbnail").notNull(),

	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

/** サムネイルテーブル（base64 WebP 画像をDBに直接保存） */
export const mangaThumbnails = mangaSchema.table("manga_thumbnails", {
	id: serial("id").primaryKey(),

	// 紐付け先の漫画ID（1漫画につき1サムネイル）
	manga_id: integer("manga_id")
		.references(() => mangas.id, { onDelete: "cascade" })
		.notNull()
		.unique(),

	// base64エンコードされたWebP画像（幅320px, quality 0.6）
	thumbnail: text("thumbnail").notNull(),

	// 何ページ目から生成したか（情報として保持）
	source_page: integer("source_page").notNull(),

	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

/** 漫画タグテーブル（タグ名はschema内でユニーク） */
export const mangaTags = mangaSchema.table(
	"tags",
	{
		id: serial("id").primaryKey(),
		name: varchar("name", { length: 50 }).notNull(),
		created_at: timestamp("created_at").notNull().defaultNow(),
		updated_at: timestamp("updated_at").notNull().defaultNow(),
	},
	(t) => [unique().on(t.name)],
);

/** 漫画とタグの中間テーブル */
export const mangaMangaTags = mangaSchema.table(
	"manga_tags",
	{
		id: serial("id").primaryKey(),
		// 紐付け先の漫画ID
		manga_id: integer("manga_id")
			.references(() => mangas.id, { onDelete: "cascade" })
			.notNull(),
		// 紐付けるタグID
		tag_id: integer("tag_id")
			.references(() => mangaTags.id, { onDelete: "cascade" })
			.notNull(),
		created_at: timestamp("created_at").notNull().defaultNow(),
		updated_at: timestamp("updated_at").notNull().defaultNow(),
	},
	(t) => [unique().on(t.manga_id, t.tag_id)],
);
