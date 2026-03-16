import { desc, eq } from "drizzle-orm";
import { notifiedMails } from "../../../db/schema/mail.js";
import type { NotifiedMail } from "../../../types/mail.js";

/**
 * [一覧取得] メール一覧を取得（message_idでフィルタリング可能）
 */
export const getNotifiedMails = async (
	db: typeof import("../../db.js").db,
	messageId?: string,
): Promise<NotifiedMail[]> => {
	// Drizzle はイミュータブルなビルダーのため、where の戻り値を必ずチェーンする
	if (messageId) {
		return await db
			.select()
			.from(notifiedMails)
			.where(eq(notifiedMails.message_id, messageId))
			.orderBy(desc(notifiedMails.notified_at));
	}
	return await db
		.select()
		.from(notifiedMails)
		.orderBy(desc(notifiedMails.notified_at));
};

/** [登録] 通知済みメールをDBに保存する */
export const insertNotifiedMail = async (
	db: typeof import("../../db.js").db,
	values: Omit<
		NotifiedMail,
		"id" | "notified_at" | "created_at" | "updated_at"
	>,
): Promise<void> => {
	await db.insert(notifiedMails).values({
		...values,
		notified_at: new Date(),
	});
};
