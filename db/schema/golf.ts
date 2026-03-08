import {
	boolean,
	date,
	doublePrecision,
	integer,
	pgSchema,
	serial,
	text,
	timestamp,
} from "drizzle-orm/pg-core";

// `golf`スキーマのテーブル
export const golfSchema = pgSchema("golf");

// ゴルフ場テーブル
export const clubs = golfSchema.table("clubs", {
	id: serial("id").primaryKey(),
	name: text("name").notNull().unique(),
	address: text("address"),
	latitude: doublePrecision("latitude"),
	longitude: doublePrecision("longitude"),
	// 未訪問フラグ（true = 行った, false = まだ行っていない）
	visited: boolean("visited").notNull().default(false),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// コーステーブル
export const courses = golfSchema.table("courses", {
	id: serial("id").primaryKey(),
	club_id: integer("club_id")
		.references(() => clubs.id)
		.notNull(),
	name: text("name").notNull(),
	hole_count: integer("hole_count").notNull().default(9),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// ホールテーブル
export const holes = golfSchema.table("holes", {
	id: serial("id").primaryKey(),
	course_id: integer("course_id")
		.references(() => courses.id)
		.notNull(),
	hole_number: integer("hole_number").notNull(),
	par: integer("par").notNull(),
	yards: integer("yards"),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// ラウンドテーブル
export const rounds = golfSchema.table("rounds", {
	id: serial("id").primaryKey(),
	played_at: timestamp("played_at").notNull(),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// ラウンドとコースの中間テーブル
export const roundCourses = golfSchema.table("round_courses", {
	id: serial("id").primaryKey(),
	round_id: integer("round_id")
		.references(() => rounds.id)
		.notNull(),
	course_id: integer("course_id")
		.references(() => courses.id)
		.notNull(),
	order: integer("order").notNull(), // 1 or 2
});

// スコアテーブル
export const scores = golfSchema.table("scores", {
	id: serial("id").primaryKey(),
	round_id: integer("round_id")
		.references(() => rounds.id)
		.notNull(),
	hole_id: integer("hole_id")
		.references(() => holes.id)
		.notNull(),
	strokes: integer("strokes").notNull(),
	putters: integer("putters").notNull(),
	tee_shot_club: text("tee_shot_club"),
	// 打球方向: ミドル/ロング='左'|'FW'|'右', ショート='オーバー'|'左'|'ワンオン'|'右'|'ショート'
	tee_shot_direction: text("tee_shot_direction"),
	// 当たり: 'シャンク'|'スライス'|'ストレート'|'天ぷら'|'トップ'|'チーピン'|'プッシュアウト'
	tee_shot_result: text("tee_shot_result"),
	ob: integer("ob"),
	bunker: integer("bunker"),
	penalty: integer("penalty"),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// マイクラブセットテーブル（自分のゴルフクラブ用具を管理）
export const myClubs = golfSchema.table("my_clubs", {
	id: serial("id").primaryKey(),
	name: text("name").notNull(), // 表示名（例: ドライバー, 7番アイアン）
	product_name: text("product_name"), // 製品名（例: AiSmoke, Vokey SM10）
	club_number: text("club_number").notNull(), // 番手（例: 1W, 5I, SW, LW）
	loft_angle: doublePrecision("loft_angle"), // ロフト角（例: 22.0, 48.0）
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// 練習日記テーブル（日々の練習内容をメモするための日記）
export const practiceNotes = golfSchema.table("practice_notes", {
	id: serial("id").primaryKey(),
	title: text("title").notNull(), // 日記のタイトル（例: ドライバー練習）
	content: text("content").notNull().default(""), // 本文（Markdown形式）
	practiced_at: date("practiced_at").notNull(), // 練習日
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// 距離メモテーブル（クラブ・状況別の飛距離や打ち方をメモするための情報）
export const distanceNotes = golfSchema.table("distance_notes", {
	id: serial("id").primaryKey(),
	title: text("title").notNull(), // メモのタイトル（例: 58°フルショット、冬場の補正）
	yards: integer("yards"), // 目安の飛距離（ヤード）。状況メモなど距離が不定の場合はnull
	content: text("content").notNull().default(""), // 詳細メモ（例: 腰までの高さのスイング、-10Y補正）
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});
