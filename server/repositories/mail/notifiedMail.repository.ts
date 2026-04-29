import { desc, eq } from "drizzle-orm";
import { notifiedMails } from "../../../db/schema/mail.js";
import type { NotifiedMail } from "../../../types/mail.js";

type DbType = typeof import("../../db.js").db;

/** Repository インターフェース */
export interface NotifiedMailRepository {
	findAll(messageId?: string): Promise<NotifiedMail[]>;
	create(
		values: Omit<
			NotifiedMail,
			"id" | "notified_at" | "created_at" | "updated_at"
		>,
	): Promise<void>;
}

/** DrizzleORM を使った Repository の実装 */
export const createNotifiedMailRepository = (
	db: DbType,
): NotifiedMailRepository => ({
	/**
	 * [一覧取得] メール一覧を取得（message_idでフィルタリング可能）
	 * Drizzle はイミュータブルなビルダーのため、where の戻り値を必ずチェーンする
	 */
	findAll: async (messageId) => {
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
	},

	/** [登録] 通知済みメールをDBに保存する */
	create: async (values) => {
		await db.insert(notifiedMails).values({
			...values,
			notified_at: new Date(),
		});
	},
});
