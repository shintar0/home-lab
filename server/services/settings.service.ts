// server/services/settings.service.ts

import { settings } from "../../db/schema/common.js";
import { db } from "../db.js";

/**
 * 全設定を取得
 */
export const getSettings = async (): Promise<Record<string, string>> => {
	const rows = await db.select().from(settings);

	const result: Record<string, string> = {};
	for (const row of rows) {
		result[row.key] = row.value ?? "";
	}
	return result;
};

/**
 * 設定を更新
 */
export const updateSettings = async (
	newSettings: Record<string, string>,
): Promise<void> => {
	for (const [key, value] of Object.entries(newSettings)) {
		await db.insert(settings).values({ key, value }).onConflictDoUpdate({
			target: settings.key,
			set: { value },
		});
	}
};
