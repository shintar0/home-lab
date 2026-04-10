import type { MailBlacklist, SubjectFilter } from "../../types/mail";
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

/** 件名フィルター作成リクエストボディ */
export interface SubjectFilterCreateBody {
	keyword: string;
	memo?: string | null;
}

/** 件名フィルター更新リクエストボディ */
export interface SubjectFilterUpdateBody {
	keyword: string;
	memo?: string | null;
}

/** 件名フィルター一覧を取得 */
export const getSubjectFilters = (): Promise<SubjectFilter[]> =>
	request<SubjectFilter[]>("/mail/subject-filter");

/** 件名フィルターにキーワードを追加 */
export const createSubjectFilter = (
	data: SubjectFilterCreateBody,
): Promise<SubjectFilter> =>
	request<SubjectFilter>("/mail/subject-filter", {
		method: "POST",
		body: JSON.stringify(data),
	});

/** 件名フィルターのエントリを更新 */
export const updateSubjectFilter = (
	id: number,
	data: SubjectFilterUpdateBody,
): Promise<SubjectFilter> =>
	request<SubjectFilter>(`/mail/subject-filter/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});

/** 件名フィルターからエントリを削除 */
export const deleteSubjectFilter = (id: number): Promise<void> =>
	request<void>(`/mail/subject-filter/${id}`, { method: "DELETE" });
