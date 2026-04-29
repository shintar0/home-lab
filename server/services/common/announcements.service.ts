import type { Announcement } from "../../../types/common.js";
import type { SettingsRepository } from "../../repositories/common/settings.repository.js";
import { getSettingByKey } from "./settings.service.js";

/**
 * [一覧取得] アクティブなアナウンス一覧を返す
 * 各アナウンスは既知の設定キーを確認して有効かどうか判定する
 */
export const getAnnouncements = async (
	repo: SettingsRepository,
): Promise<Announcement[]> => {
	const announcements: Announcement[] = [];

	// Gmail OAuthエラー通知済みフラグを確認
	const gmailOAuthError = await getSettingByKey(
		repo,
		"notify.gmail_oauth_error_notified",
	);
	if (gmailOAuthError?.value === "true") {
		announcements.push({
			id: "gmail_oauth_error",
			message:
				"Gmail の OAuth リフレッシュトークンが失効しています。再認証が必要です。",
			level: "warning",
		});
	}

	return announcements;
};
