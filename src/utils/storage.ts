/**
 * UI状態の永続化管理ユーティリティ
 *
 * 役割:
 * - ユーザーの画面操作状態を永続化（有効期限なし）
 * - ページリロード後も状態を復元してUXを向上
 * - タブ選択、フィルター条件、ソート順など
 *
 * 注意:
 * - APIレスポンスのキャッシュには cache.ts を使用してください
 * - プレフィックス: "homelab:state:" を使用
 */

/**
 * localStorage キーの定義
 */
export const STORAGE_KEYS = {
	/** NOTEのビューモード (editor / split / preview) */
	NOTE_VIEW_MODE: "homelab:state:note-viewMode",
} as const;

/**
 * localStorageから値を取得
 */
export const loadFromStorage = <T>(key: string, defaultValue: T): T => {
	try {
		const stored = localStorage.getItem(key);
		return stored ? JSON.parse(stored) : defaultValue;
	} catch {
		return defaultValue;
	}
};

/**
 * localStorageに値を保存
 */
export const saveToStorage = (key: string, value: unknown): void => {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch (error) {
		console.error("Failed to save to localStorage:", error);
	}
};

/**
 * localStorageから値を削除
 */
export const removeFromStorage = (key: string): void => {
	try {
		localStorage.removeItem(key);
	} catch (error) {
		console.error("Failed to remove from localStorage:", error);
	}
};

/**
 * 指定されたプレフィックスで始まるすべてのキーをクリア
 */
export const clearStorageByPrefix = (prefix: string): void => {
	try {
		const keys = Object.keys(localStorage);
		keys.forEach((key) => {
			if (key.startsWith(prefix)) {
				localStorage.removeItem(key);
			}
		});
	} catch (error) {
		console.error("Failed to clear localStorage by prefix:", error);
	}
};
