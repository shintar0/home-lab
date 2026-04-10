import { eq } from "drizzle-orm";
import { settings } from "../../../db/schema/common.js";
import type { Settings } from "../../../types/common.js";

/**
 * [一覧取得]　全設定の取得
 * @return 設定のキーと値のオブジェクト
 */
export const getSettings = async (
	db: typeof import("../../db.js").db,
): Promise<Settings[]> => {
	return await db.select().from(settings);
};

/**
 * [1件取得] キーで設定を取得
 * @param key 設定キー
 * @return 設定（存在しない場合は null）
 */
export const getSettingByKey = async (
	db: typeof import("../../db.js").db,
	key: string,
): Promise<Settings | null> => {
	const result = await db
		.select()
		.from(settings)
		.where(eq(settings.key, key))
		.limit(1);
	return result[0] ?? null;
};

/**
 * [作成・更新] 設定の更新
 * @param newSetting 更新する設定
 * @return 更新された設定
 */
export const upsertSettings = async (
	db: typeof import("../../db.js").db,
	newSetting: Omit<Settings, "created_at" | "updated_at">,
): Promise<Settings> => {
	const result = await db
		.insert(settings)
		.values(newSetting)
		.onConflictDoUpdate({
			target: settings.key,
			set: {
				value: newSetting.value,
				updated_at: new Date(),
			},
		})
		.returning();
	return result[0];
};
