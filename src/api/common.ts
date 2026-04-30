import type { Announcement, Settings } from "../../types/common.js";
import { request } from "./client.js";

/**
 * アクティブなアナウンス一覧を取得する
 */
export const fetchAnnouncements = (): Promise<Announcement[]> =>
	request<Announcement[]>("/common/announcements");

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
 * @returns match: true なら一致、false なら不一致
 */
export const verifySettingsPassword = (
	password: string,
): Promise<{ match: boolean }> =>
	request<{ match: boolean }>("/common/settings-password/verify", {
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

/**
 * 全設定を取得する
 */
export const fetchSettings = (): Promise<Settings[]> =>
	request<Settings[]>("/common/settings");

/**
 * 設定値を更新する
 */
export const updateSettings = (key: string, value: string): Promise<unknown> =>
	request<unknown>("/common/settings", {
		method: "PUT",
		body: JSON.stringify({ key, value }),
	});

// ---- スーパーシークレットパスワード ----

/**
 * スーパーシークレットパスワードが設定済みかどうかを取得する
 */
export const fetchSuperSecretPasswordStatus =
	(): Promise<SettingsPasswordStatus> =>
		request<SettingsPasswordStatus>("/common/super-secret-password/status");

/**
 * スーパーシークレットパスワードを検証する
 * @returns match: true なら一致、false なら不一致
 */
export const verifySuperSecretPassword = (
	password: string,
): Promise<{ match: boolean }> =>
	request<{ match: boolean }>("/common/super-secret-password/verify", {
		method: "POST",
		body: JSON.stringify({ password }),
	});

/**
 * スーパーシークレットパスワードを設定または変更する
 * 変更時は currentPassword も渡す
 */
export const setupSuperSecretPassword = (
	password: string,
	currentPassword?: string,
): Promise<{ success: boolean }> =>
	request<{ success: boolean }>("/common/super-secret-password/setup", {
		method: "POST",
		body: JSON.stringify({ password, currentPassword }),
	});
