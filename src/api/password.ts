import type { Credential, PasswordEntry } from "../../types/password";
import { request } from "./client";

/** 一覧取得のクエリパラメータ */
export interface GetPasswordEntriesParams {
	q?: string;
	loginType?: "id_pw" | "social" | "other";
}

/** POST / PUT のリクエストボディ */
export interface PasswordEntryBody {
	serviceName: string;
	url?: string;
	credential: Credential;
	memo?: string;
}

/**
 * パスワードエントリの一覧を取得
 *
 * @param params 検索・フィルタリング条件
 * @returns パスワードエントリの配列
 */
export const getPasswordEntries = async (
	params?: GetPasswordEntriesParams,
): Promise<PasswordEntry[]> => {
	return request<PasswordEntry[]>("/passwords", {
		params: params as Record<string, string | undefined>,
	});
};

/**
 * パスワードエントリを新規作成
 *
 * @param data 作成するエントリ情報
 * @returns 作成されたパスワードエントリ
 */
export const createPasswordEntry = async (
	data: PasswordEntryBody,
): Promise<PasswordEntry> => {
	return request<PasswordEntry>("/passwords", {
		method: "POST",
		body: JSON.stringify(data),
	});
};

/**
 * パスワードエントリを更新
 *
 * @param id エントリID
 * @param data 更新するエントリ情報
 * @returns 更新されたパスワードエントリ
 */
export const updatePasswordEntry = async (
	id: number,
	data: PasswordEntryBody,
): Promise<PasswordEntry> => {
	return request<PasswordEntry>(`/passwords/${id}`, {
		method: "PUT",
		body: JSON.stringify(data),
	});
};

/**
 * パスワードエントリを削除
 *
 * @param id エントリID
 */
export const deletePasswordEntry = async (id: number): Promise<void> => {
	await request<void>(`/passwords/${id}`, { method: "DELETE" });
};
