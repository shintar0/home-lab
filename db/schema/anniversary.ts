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
// updated_atはトリガーで自動更新する想定
export const days = anniversarySchema.table("day", {
	id: serial("id").primaryKey(),
	date: date("date").notNull(),
	name: text("name").notNull(),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// ジャンルテーブル
// updated_atはトリガーで自動更新する想定
export const genres = anniversarySchema.table("genre", {
	id: serial("id").primaryKey(),
	name: text("name").notNull().unique(),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

// 記念日とジャンルの中間テーブル
// updated_atはトリガーで自動更新する想定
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
