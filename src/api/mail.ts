import type { MailBlacklist } from "../../types/mail";
import { request } from "./client";

/** ブラックリスト作成リクエストボディ */
export interface MailBlacklistCreateBody {
	email: string;
	memo?: string | null;
}

/** ブラックリスト更新リクエストボディ */
export interface MailBlacklistUpdateBody {
	email: string;
	memo?: string | null;
}

/** ブラックリスト一覧を取得 */
export const getMailBlacklist = (): Promise<MailBlacklist[]> =>
	request<MailBlacklist[]>("/mail/blacklist");

/** ブラックリストにメールアドレスを追加 */
export const createMailBlacklist = (
	data: MailBlacklistCreateBody,
): Promise<MailBlacklist> =>
	request<MailBlacklist>("/mail/blacklist", {
		method: "POST",
		body: JSON.stringify(data),
	});

/** ブラックリストのエントリを更新 */
export const updateMailBlacklist = (
	id: number,
	data: MailBlacklistUpdateBody,
): Promise<MailBlacklist> =>
	request<MailBlacklist>(`/mail/blacklist/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});

/** ブラックリストからエントリを削除 */
export const deleteMailBlacklist = (id: number): Promise<void> =>
	request<void>(`/mail/blacklist/${id}`, { method: "DELETE" });
