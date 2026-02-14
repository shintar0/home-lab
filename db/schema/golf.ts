import {
	doublePrecision,
	integer,
	pgSchema,
	serial,
	text,
	timestamp,
} from "drizzle-orm/pg-core";

// `golf`スキーマのテーブル
export const golfSchema = pgSchema("golf");

// コーステーブル
export const courses = golfSchema.table("courses", {
	id: serial("id").primaryKey(),
	name: text("name").notNull().unique(),
	address: text("address"),
	latitude: doublePrecision("latitude"),
	longitude: doublePrecision("longitude"),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

/**
 * コース（schema: golf, table: courses）
 * @property id - コースID（主キー）
 * @property name - コース名（ユニーク, Not Null）
 * @property address - 住所
 * @property latitude - 緯度
 * @property longitude - 経度
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Courses = typeof courses.$inferSelect;

// ホールテーブル
export const holes = golfSchema.table("holes", {
	id: serial("id").primaryKey(),
	course_id: integer("course_id")
		.references(() => courses.id)
		.notNull(),
	hole_number: integer("hole_number").notNull(),
	par: integer("par").notNull(),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

/**
 * ホール（schema: golf, table: holes）
 * @property id - ホールID（主キー）
 * @property course_id - コースID（Not Null）
 * @property hole_number - ホール番号（Not Null）
 * @property par - パー（Not Null）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Holes = typeof holes.$inferSelect;

// ラウンドテーブル
export const rounds = golfSchema.table("rounds", {
	id: serial("id").primaryKey(),
	course_id: integer("course_id")
		.references(() => courses.id)
		.notNull(),
	played_at: timestamp("played_at").notNull(),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

/**
 * ラウンド（schema: golf, table: rounds）
 * @property id - ラウンドID（主キー）
 * @property course_id - コースID（Not Null）
 * @property played_at - プレイ日時（Not Null）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Rounds = typeof rounds.$inferSelect;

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
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

/**
 * スコア（schema: golf, table: scores）
 * @property id - スコアID（主キー）
 * @property round_id - ラウンドID（Not Null）
 * @property hole_id - ホールID（Not Null）
 * @property strokes - 打数（Not Null）
 * @property putters - パター数（Not Null）
 * @property created_at - 作成日時
 * @property updated_at - 更新日時
 */
export type Scores = typeof scores.$inferSelect;
