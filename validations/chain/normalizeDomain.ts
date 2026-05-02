/**
 * ドメイン文字列を正規化するヘルパー
 * - `https://www.example.com/path` → `www.example.com/path`
 * - `https://www.example.com` → `www.example.com`
 * - `www.example.com/path` → `www.example.com/path`
 * - `www.example.com` → `www.example.com`
 * - `www.example.com/path/` → `www.example.com/path`（末尾スラッシュを除去）
 * - `HTTP://www.example.com/path` → `www.example.com/path`（大文字プロトコルも対応）
 */
export const normalizeDomain = (input: string): string => {
	const trimmed = input.trim();
	const lower = trimmed.toLowerCase();
	try {
		let url: URL;
		// プロトコルが含まれている場合はURLとしてパース（大文字小文字を区別しない）
		if (lower.startsWith("http://") || lower.startsWith("https://")) {
			url = new URL(trimmed);
		} else {
			// ドメインのみの場合は https:// を付けてパース
			url = new URL(`https://${trimmed}`);
		}
		// パスを取得し、末尾スラッシュを除去する（ルート "/" はそのまま空文字に）
		const pathname = url.pathname.replace(/\/+$/, "");
		return url.hostname + pathname;
	} catch {
		return trimmed;
	}
};
