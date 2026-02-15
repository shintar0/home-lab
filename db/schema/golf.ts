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

// ゴルフ場テーブル
export const clubs = golfSchema.table("clubs", {
	id: serial("id").primaryKey(),
	name: text("name").notNull().unique(),
	address: text("address"),
	latitude: doublePrecision("latitude"),
	longitude: doublePrecision("longitude"),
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
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});
