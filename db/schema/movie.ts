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

export const movieSchema = pgSchema("movie");

/** 動画メタデータテーブル（実ファイルはR2に保存） */
export const movies = movieSchema.table("movies", {
	id: serial("id").primaryKey(),

	// 動画タイトル
	title: varchar("title", { length: 255 }).notNull(),

	// R2上のファイルパス（例: movie/12345.mp4）
	r2_key: varchar("r2_key", { length: 512 }).notNull(),

	// 動画の長さ（秒）
	duration_sec: integer("duration_sec"),

	// サムネイル画像のR2キー（省略可）
	thumbnail_key: text("thumbnail_key"),

	// 隠しフラグ（認証後のみ表示）
	hidden: boolean("hidden").notNull().default(false),

	// スーパーシークレットフラグ（専用暗証番号での認証後のみ表示）
	super_secret: boolean("super_secret").notNull().default(false),

	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

/** 動画タグテーブル（タグ名はschema内でユニーク） */
export const movieTags = movieSchema.table(
	"tags",
	{
		id: serial("id").primaryKey(),
		name: varchar("name", { length: 50 }).notNull(),
		created_at: timestamp("created_at").notNull().defaultNow(),
		updated_at: timestamp("updated_at").notNull().defaultNow(),
	},
	(t) => [unique().on(t.name)],
);

/** 動画とタグの中間テーブル */
export const movieMovieTags = movieSchema.table(
	"movie_tags",
	{
		id: serial("id").primaryKey(),
		// 紐付け先の動画ID
		movie_id: integer("movie_id")
			.references(() => movies.id, { onDelete: "cascade" })
			.notNull(),
		// 紐付けるタグID
		tag_id: integer("tag_id")
			.references(() => movieTags.id, { onDelete: "cascade" })
			.notNull(),
		created_at: timestamp("created_at").notNull().defaultNow(),
		updated_at: timestamp("updated_at").notNull().defaultNow(),
	},
	(t) => [unique().on(t.movie_id, t.tag_id)],
);
