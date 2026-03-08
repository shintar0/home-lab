import {
	integer,
	pgSchema,
	serial,
	text,
	timestamp,
} from "drizzle-orm/pg-core";

// `mahjong`スキーマのテーブル
export const mahjongSchema = pgSchema("mahjong");

// プレーヤーテーブル
export const players = mahjongSchema.table("players", {
	id: serial("id").primaryKey(),
	name: text("name").notNull().unique(),
	color: text("color").notNull(), // カラーコード（例: #FF5733）
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// 対局テーブル（1回のイベント）
export const matches = mahjongSchema.table("matches", {
	id: serial("id").primaryKey(),
	played_at: timestamp("played_at").notNull(), // 対局日時
	name: text("name"), // 対局名（任意）
	location: text("location"), // 場所名（任意）
	match_type: integer("match_type").notNull().default(4), // 4麻=4, 3麻=3
	game_fee: integer("game_fee").notNull().default(0), // ゲーム代（P）
	fly_threshold: integer("fly_threshold").notNull().default(0), // 飛び閾値（点）
	rate: integer("rate").notNull().default(50), // レート（P/千点）
	chip_rate: integer("chip_rate").notNull().default(100), // チップレート（P/枚）
	uma_type: text("uma_type").notNull().default("10-20"), // 順位ウマ: 'none' or '10-20'
	bottom_uma: integer("bottom_uma").notNull().default(0), // 沈みウマ（点）
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// 対局参加プレーヤーテーブル
export const matchPlayers = mahjongSchema.table("match_players", {
	id: serial("id").primaryKey(),
	match_id: integer("match_id")
		.references(() => matches.id)
		.notNull(),
	player_id: integer("player_id")
		.references(() => players.id)
		.notNull(),
	chip: integer("chip").notNull().default(0), // 対局全体のチップ枚数
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// ゲームテーブル（1対局内の個々のゲーム）
export const games = mahjongSchema.table("games", {
	id: serial("id").primaryKey(),
	match_id: integer("match_id")
		.references(() => matches.id)
		.notNull(),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// ゲームスコアテーブル（各ゲームの各プレーヤーの点数）
export const gameScores = mahjongSchema.table("game_scores", {
	id: serial("id").primaryKey(),
	game_id: integer("game_id")
		.references(() => games.id)
		.notNull(),
	player_id: integer("player_id")
		.references(() => players.id)
		.notNull(),
	score: integer("score").notNull(), // 点数（例: 30000）
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});
