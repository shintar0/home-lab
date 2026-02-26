import { request } from "./client.js";

/** 設定パスワードのステータスレスポンス型 */
type SettingsPasswordStatus = {
	configured: boolean;
};

/**
 * 設定パスワードが設定済みかどうかを取得する
 */
export const fetchSettingsPasswordStatus =
	(): Promise<SettingsPasswordStatus> =>
		request<SettingsPasswordStatus>("/common/settings-password/status");

/**
 * 設定パスワードを検証する
 * @throws パスワードが正しくない場合
 */
export const verifySettingsPassword = (
	password: string,
): Promise<{ success: boolean }> =>
	request<{ success: boolean }>("/common/settings-password/verify", {
		method: "POST",
		body: JSON.stringify({ password }),
	});

/**
 * 設定パスワードを設定または変更する
 * 変更時は currentPassword も渡す
 */
export const setupSettingsPassword = (
	password: string,
	currentPassword?: string,
): Promise<{ success: boolean }> =>
	request<{ success: boolean }>("/common/settings-password/setup", {
		method: "POST",
		body: JSON.stringify({ password, currentPassword }),
	});
