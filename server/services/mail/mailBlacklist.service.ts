import type { MailBlacklist } from "../../../types/mail.js";
import { NotFoundError } from "../../errors/NotFoundError.js";
import type { MailBlacklistRepository } from "../../repositories/mail/mailBlacklist.repository.js";

/** [一覧取得] ブラックリスト一覧を取得する */
export const getMailBlacklist = async (
	repo: MailBlacklistRepository,
): Promise<MailBlacklist[]> => {
	return await repo.findAll();
};

/** [メールアドレス一覧取得] ブロック判定用にemailのみ取得する */
export const getBlacklistedEmails = async (
	repo: MailBlacklistRepository,
): Promise<string[]> => {
	return await repo.findAllEmails();
};

/** [登録] ブラックリストにメールアドレスを追加する */
export const insertMailBlacklist = async (
	repo: MailBlacklistRepository,
	values: { email: string; memo?: string | null },
): Promise<MailBlacklist> => {
	return await repo.create(values);
};

/** [更新] ブラックリストのエントリを更新する
 * @throws {NotFoundError} エントリが見つからない場合
 */
export const updateMailBlacklist = async (
	repo: MailBlacklistRepository,
	id: number,
	values: { email: string; memo?: string | null },
): Promise<MailBlacklist> => {
	const result = await repo.update(id, values);
	if (!result) {
		throw new NotFoundError(`Blacklist entry with ID ${id} not found.`);
	}
	return result;
};

/** [削除] ブラックリストからエントリを削除する
 * @throws {NotFoundError} エントリが見つからない場合
 */
export const deleteMailBlacklist = async (
	repo: MailBlacklistRepository,
	id: number,
): Promise<void> => {
	const deleted = await repo.delete(id);
	if (!deleted) {
		throw new NotFoundError(`Blacklist entry with ID ${id} not found.`);
	}
};
