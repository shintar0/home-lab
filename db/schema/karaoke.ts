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

export const karaokeSchema = pgSchema("karaoke");

/** カラオケアーティストテーブル（アーティスト名はschema内でユニーク） */
export const karaokeArtists = karaokeSchema.table(
	"artists",
	{
		id: serial("id").primaryKey(),

		// アーティスト名（必須）
		name: varchar("name", { length: 255 }).notNull(),

		created_at: timestamp("created_at").notNull().defaultNow(),
		updated_at: timestamp("updated_at").notNull().defaultNow(),
	},
	(t) => [unique().on(t.name)],
);

/** カラオケ曲テーブル */
export const karaokeSongs = karaokeSchema.table("songs", {
	id: serial("id").primaryKey(),

	// 曲名（必須）
	title: varchar("title", { length: 255 }).notNull(),

	// アーティストID（必須）
	artist_id: integer("artist_id")
		.references(() => karaokeArtists.id, { onDelete: "restrict" })
		.notNull(),

	// サムネイル画像（base64エンコード、任意）
	thumbnail: text("thumbnail"),

	// 歌唱難易度（easy: 簡単 / normal: 普通 / hard: 難しい）
	difficulty: varchar("difficulty", { length: 10 }).notNull(),

	// 習熟度（owned: 持ち歌 / almost: あとちょっと / vague: あやふや）
	proficiency: varchar("proficiency", { length: 10 }).notNull(),

	// カラオケで歌ったことがあるか
	has_sung: boolean("has_sung").notNull().default(false),

	// 歌えるか（true: デフォルト。false: 練習した結果、音域・リズム等の理由で「歌えない」と判定済み）
	// ※ 否定フラグではなく肯定フラグ（default=true）なので、
	//   false になるのは「歌えない」と明示的に判定した曲のみ。
	//   UIでは false のときだけ「歌えない」バッジを表示し、true は何も表示しない。
	can_sing: boolean("can_sing").notNull().default(true),

	// キーシフト（-12〜+12、0は原曲キー。-12は1オクターブ下げ）
	key_shift: integer("key_shift").notNull().default(0),

	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

/** カラオケシチュエーションテーブル（シチュエーション名はschema内でユニーク） */
export const karaokeSituations = karaokeSchema.table(
	"situations",
	{
		id: serial("id").primaryKey(),
		name: varchar("name", { length: 50 }).notNull(),
		created_at: timestamp("created_at").notNull().defaultNow(),
		updated_at: timestamp("updated_at").notNull().defaultNow(),
	},
	(t) => [unique().on(t.name)],
);

/** 曲とシチュエーションの中間テーブル */
export const karaokeSongSituations = karaokeSchema.table(
	"song_situations",
	{
		id: serial("id").primaryKey(),
		// 紐付け先の曲ID
		song_id: integer("song_id")
			.references(() => karaokeSongs.id, { onDelete: "cascade" })
			.notNull(),
		// 紐付けるシチュエーションID
		situation_id: integer("situation_id")
			.references(() => karaokeSituations.id, { onDelete: "cascade" })
			.notNull(),
		created_at: timestamp("created_at").notNull().defaultNow(),
		updated_at: timestamp("updated_at").notNull().defaultNow(),
	},
	(t) => [unique().on(t.song_id, t.situation_id)],
);
