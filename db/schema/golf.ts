import {
	boolean,
	doublePrecision,
	integer,
	pgSchema,
	serial,
	text,
	timestamp,
	unique,
	varchar,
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

// ゴルフ場タグテーブル
export const clubTags = golfSchema.table(
	"club_tags",
	{
		id: serial("id").primaryKey(),
		name: varchar("name", { length: 50 }).notNull(),
		created_at: timestamp("created_at").notNull().defaultNow(),
		updated_at: timestamp("updated_at").notNull().defaultNow(),
	},
	(t) => [unique().on(t.name)],
);

// ゴルフ場とタグの中間テーブル
export const clubClubTags = golfSchema.table(
	"club_club_tags",
	{
		id: serial("id").primaryKey(),
		club_id: integer("club_id")
			.references(() => clubs.id, { onDelete: "cascade" })
			.notNull(),
		tag_id: integer("tag_id")
			.references(() => clubTags.id, { onDelete: "cascade" })
			.notNull(),
		created_at: timestamp("created_at").notNull().defaultNow(),
		updated_at: timestamp("updated_at").notNull().defaultNow(),
	},
	(t) => [unique().on(t.club_id, t.tag_id)],
);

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

// 同伴者テーブル
export const companions = golfSchema.table("companions", {
	id: serial("id").primaryKey(),
	name: varchar("name", { length: 100 }).notNull(),
	// base64エンコードされたWebP画像（幅320px, quality 0.6）nullable
	icon: text("icon"),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// ラウンドと同伴者の中間テーブル
export const roundCompanions = golfSchema.table(
	"round_companions",
	{
		id: serial("id").primaryKey(),
		round_id: integer("round_id")
			.references(() => rounds.id, { onDelete: "cascade" })
			.notNull(),
		companion_id: integer("companion_id")
			.references(() => companions.id, { onDelete: "cascade" })
			.notNull(),
		created_at: timestamp("created_at").notNull().defaultNow(),
		updated_at: timestamp("updated_at").notNull().defaultNow(),
	},
	(t) => [unique().on(t.round_id, t.companion_id)],
);
