import { pgSchema, serial, text, timestamp } from "drizzle-orm/pg-core";

// `mail`スキーマのテーブル
export const mailSchema = pgSchema("mail");

/** 通知済みメールテーブル */
export const notifiedMails = mailSchema.table("notified_mails", {
	id: serial("id").primaryKey(),
	message_id: text("message_id").notNull().unique(),
	from: text("from").notNull(),
	subject: text("subject").notNull(),
	notified_at: timestamp("notified_at").notNull().defaultNow(),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});
