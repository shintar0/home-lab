import {
	date,
	integer,
	pgSchema,
	serial,
	text,
	timestamp,
} from "drizzle-orm/pg-core";

// `anniversary`スキーマのテーブル
export const anniversarySchema = pgSchema("anniversary");

// 記念日テーブル
export const days = anniversarySchema.table("day", {
	id: serial("id").primaryKey(),
	date: date("date").notNull(),
	name: text("name").notNull(),
	// 期間終了日（旅行など複数日イベント用、nullは単日）
	end_date: date("end_date"),
	// 繰り返し種別: yearly（毎年）/ monthly（毎月）/ none（繰り返しなし）/ null（後方互換でyearlyとして扱う）
	repeat_type: text("repeat_type"),
	// 種別: anniversary（記念日）/ memory（思い出）
	event_type: text("event_type").notNull().default("anniversary"),
	// コメント・メモ（日記）
	memo: text("memo"),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// ジャンルテーブル
export const genres = anniversarySchema.table("genre", {
	id: serial("id").primaryKey(),
	name: text("name").notNull().unique(),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// 記念日とジャンルの中間テーブル
export const dayGenres = anniversarySchema.table("day_genre", {
	id: serial("id").primaryKey(),
	day_id: integer("day_id")
		.references(() => days.id)
		.notNull(),
	genre_id: integer("genre_id")
		.references(() => genres.id)
		.notNull(),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});
