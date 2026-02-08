import { db } from "../db.js";

/**
 * 全設定を取得
 */
export const getSettings = (): Record<string, string> => {
	const stmt = db.prepare("SELECT key, value FROM settings");
	const rows = stmt.all() as { key: string; value: string }[];
	const settings: Record<string, string> = {};
	for (const row of rows) {
		settings[row.key] = row.value;
	}
	return settings;
};

/**
 * 設定を更新
 */
export const updateSettings = (settings: Record<string, string>): void => {
	const stmt = db.prepare(
		"INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",
	);

	for (const [key, value] of Object.entries(settings)) {
		stmt.run(key, value);
	}
};
