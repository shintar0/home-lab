import { pgSchema, serial, text, timestamp } from "drizzle-orm/pg-core";

export const noteSchema = pgSchema("note");

// ノートファイルテーブル
export const files = noteSchema.table("files", {
	id: serial("id").primaryKey(),
	name: text("name").notNull(),
	content: text("content").notNull().default(""),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});
