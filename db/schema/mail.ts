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

/** メール通知ブラックリストテーブル */
export const mailBlacklist = mailSchema.table("mail_blacklist", {
	id: serial("id").primaryKey(),
	email: text("email").notNull().unique(),
	memo: text("memo"),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});

/** 件名フィルターテーブル（キーワードが件名に含まれるメールをブロック） */
export const subjectFilters = mailSchema.table("subject_filters", {
	id: serial("id").primaryKey(),
	keyword: text("keyword").notNull().unique(),
	memo: text("memo"),
	created_at: timestamp("created_at").notNull().defaultNow(),
	updated_at: timestamp("updated_at").notNull().defaultNow(),
});
