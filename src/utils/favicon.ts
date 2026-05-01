/**
 * Google Favicon APIのURLを生成する
 * @param domain ドメイン（例: www.mcdonalds.com）
 * @param size 取得サイズ（デフォルト: 128）
 */
export function getFaviconUrl(domain: string, size = 128): string {
	return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=${size}`;
}
