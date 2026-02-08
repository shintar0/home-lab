/**
 * APIレスポンスの一時キャッシュ管理ユーティリティ
 *
 * 役割:
 * - APIから取得したデータを一時的にキャッシュ（有効期限あり）
 * - ネットワークリクエストの削減とパフォーマンス向上
 * - バックグラウンドでのデータ更新（stale-while-revalidate戦略）
 *
 * 注意:
 * - UI状態の永続化には storage.ts を使用してください
 * - プレフィックス: "ReplaceME:cache:" を使用
 */

interface CacheItem<T> {
	data: T;
	timestamp: number;
	expiresIn: number; // ミリ秒
}

const CACHE_PREFIX = "ReplaceME:cache:";

/**
 * キャッシュにデータを保存
 */
export function setCache<T>(
	key: string,
	data: T,
	expiresIn = 5 * 60 * 1000,
): void {
	try {
		const cacheItem: CacheItem<T> = {
			data,
			timestamp: Date.now(),
			expiresIn,
		};
		localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(cacheItem));
	} catch (error) {
		console.error("Failed to set cache:", error);
		// LocalStorageの容量制限エラーの場合、古いキャッシュをクリア
		if (error instanceof DOMException && error.name === "QuotaExceededError") {
			clearExpiredCache();
		}
	}
}

/**
 * キャッシュからデータを取得
 * 有効期限切れの場合はnullを返す
 */
export function getCache<T>(key: string): T | null {
	try {
		const item = localStorage.getItem(`${CACHE_PREFIX}${key}`);
		if (!item) {
			return null;
		}

		const cacheItem: CacheItem<T> = JSON.parse(item);
		const now = Date.now();

		// 有効期限チェック
		if (now - cacheItem.timestamp > cacheItem.expiresIn) {
			// 期限切れのキャッシュを削除
			removeCache(key);
			return null;
		}

		return cacheItem.data;
	} catch (error) {
		console.error("Failed to get cache:", error);
		return null;
	}
}

/**
 * 特定のキャッシュを削除
 */
export function removeCache(key: string): void {
	try {
		localStorage.removeItem(`${CACHE_PREFIX}${key}`);
	} catch (error) {
		console.error("Failed to remove cache:", error);
	}
}

/**
 * すべてのキャッシュをクリア
 */
export function clearAllCache(): void {
	try {
		const keys = Object.keys(localStorage);
		keys.forEach((key) => {
			if (key.startsWith(CACHE_PREFIX)) {
				localStorage.removeItem(key);
			}
		});
	} catch (error) {
		console.error("Failed to clear all cache:", error);
	}
}

/**
 * 期限切れのキャッシュをクリア
 */
export function clearExpiredCache(): void {
	try {
		const keys = Object.keys(localStorage);
		const now = Date.now();

		keys.forEach((key) => {
			if (!key.startsWith(CACHE_PREFIX)) {
				return;
			}

			const item = localStorage.getItem(key);
			if (!item) {
				return;
			}

			try {
				const cacheItem: CacheItem<unknown> = JSON.parse(item);
				if (now - cacheItem.timestamp > cacheItem.expiresIn) {
					localStorage.removeItem(key);
				}
			} catch {
				// パースエラーの場合は削除
				localStorage.removeItem(key);
			}
		});
	} catch (error) {
		console.error("Failed to clear expired cache:", error);
	}
}

/**
 * キャッシュ付きfetch関数
 * キャッシュがあればすぐ返し、バックグラウンドで最新データを取得
 */
export async function fetchWithCache<T>(
	url: string,
	cacheKey: string,
	options?: RequestInit,
	expiresIn?: number,
): Promise<T> {
	// キャッシュをチェック
	const cached = getCache<T>(cacheKey);

	// キャッシュがあればすぐ返す
	if (cached !== null) {
		// バックグラウンドで最新データを取得してキャッシュを更新
		fetch(url, options)
			.then((response) => response.json())
			.then((data) => setCache(cacheKey, data, expiresIn))
			.catch((error) => console.error("Background fetch failed:", error));

		return cached;
	}

	// キャッシュがない場合は通常のfetch
	const response = await fetch(url, options);
	const data = await response.json();

	// キャッシュに保存
	setCache(cacheKey, data, expiresIn);

	return data;
}
