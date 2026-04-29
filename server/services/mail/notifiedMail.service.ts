import type { NotifiedMail } from "../../../types/mail.js";
import type { NotifiedMailRepository } from "../../repositories/mail/notifiedMail.repository.js";

/** [一覧取得] メール一覧を取得（message_idでフィルタリング可能） */
export const getNotifiedMails = async (
	repo: NotifiedMailRepository,
	messageId?: string,
): Promise<NotifiedMail[]> => {
	return await repo.findAll(messageId);
};

/** [登録] 通知済みメールをDBに保存する */
export const insertNotifiedMail = async (
	repo: NotifiedMailRepository,
	values: Omit<
		NotifiedMail,
		"id" | "notified_at" | "created_at" | "updated_at"
	>,
): Promise<void> => {
	await repo.create(values);
};
