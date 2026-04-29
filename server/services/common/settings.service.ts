import type { Settings } from "../../../types/common.js";
import type { SettingsRepository } from "../../repositories/common/settings.repository.js";

/** [一覧取得] 全設定の取得 */
export const getSettings = async (
	repo: SettingsRepository,
): Promise<Settings[]> => {
	return repo.findAll();
};

/** [1件取得] キーで設定を取得 */
export const getSettingByKey = async (
	repo: SettingsRepository,
	key: string,
): Promise<Settings | null> => {
	return repo.findByKey(key);
};

/** [作成・更新] 設定の更新 */
export const upsertSettings = async (
	repo: SettingsRepository,
	newSetting: Omit<Settings, "created_at" | "updated_at">,
): Promise<Settings> => {
	return repo.upsert(newSetting);
};
