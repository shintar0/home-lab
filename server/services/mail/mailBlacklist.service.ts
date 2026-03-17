import { asc, eq } from "drizzle-orm";
import { mailBlacklist } from "../../../db/schema/mail.js";
import type { MailBlacklist } from "../../../types/mail.js";

type Db = typeof import("../../db.js").db;

/** [一覧取得] ブラックリスト一覧を取得する */
export const getMailBlacklist = async (db: Db): Promise<MailBlacklist[]> => {
	return await db
		.select()
		.from(mailBlacklist)
		.orderBy(asc(mailBlacklist.created_at));
};

/** [メールアドレス一覧取得] ブロック判定用にemailのみ取得する */
export const getBlacklistedEmails = async (db: Db): Promise<string[]> => {
	const rows = await db
		.select({ email: mailBlacklist.email })
		.from(mailBlacklist);
	return rows.map((r) => r.email);
};

/** [登録] ブラックリストにメールアドレスを追加する */
export const insertMailBlacklist = async (
	db: Db,
	values: { email: string; memo?: string | null },
): Promise<MailBlacklist> => {
	const [inserted] = await db
		.insert(mailBlacklist)
		.values({ email: values.email, memo: values.memo ?? null })
		.returning();
	return inserted;
};

/** [更新] ブラックリストのエントリを更新する */
export const updateMailBlacklist = async (
	db: Db,
	id: number,
	values: { email: string; memo?: string | null },
): Promise<MailBlacklist | null> => {
	const [updated] = await db
		.update(mailBlacklist)
		.set({
			email: values.email,
			memo: values.memo ?? null,
			updated_at: new Date(),
		})
		.where(eq(mailBlacklist.id, id))
		.returning();
	return updated ?? null;
};

/** [削除] ブラックリストからエントリを削除する */
export const deleteMailBlacklist = async (
	db: Db,
	id: number,
): Promise<boolean> => {
	const [deleted] = await db
		.delete(mailBlacklist)
		.where(eq(mailBlacklist.id, id))
		.returning();
	return !!deleted;
};
