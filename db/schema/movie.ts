import {
	boolean,
	integer,
	pgSchema,
	real,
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

	// 隠しフラグ（認証後のみ表示）
	hidden: boolean("hidden").notNull().default(false),

	// スーパーシークレットフラグ（専用暗証番号での認証後のみ表示）
	super_secret: boolean("super_secret").notNull().default(false),

	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

/** サムネイルテーブル（base64 WebP 画像をDBに直接保存） */
export const movieThumbnails = movieSchema.table("movie_thumbnails", {
	id: serial("id").primaryKey(),

	// 紐付け先の動画ID（1動画につき1サムネイル）
	movie_id: integer("movie_id")
		.references(() => movies.id, { onDelete: "cascade" })
		.notNull()
		.unique(),

	// base64エンコードされたWebP画像（320×180px WebP, quality 60）
	thumbnail: text("thumbnail").notNull(),

	// 何秒地点から生成したか（小数点対応）
	source_sec: real("source_sec").notNull(),

	// 余白の入れ方（pillarbox=左右余白、letterbox=上下余白）
	crop_position: varchar("crop_position", { length: 10 })
		.notNull()
		.default("pillarbox"),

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
