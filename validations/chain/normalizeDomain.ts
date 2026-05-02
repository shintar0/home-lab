/**
 * ドメイン文字列を正規化するヘルパー
 * - `https://www.example.com/path` → `www.example.com/path`
 * - `https://www.example.com` → `www.example.com`
 * - `www.example.com/path` → `www.example.com/path`
 * - `www.example.com` → `www.example.com`
 */
export const normalizeDomain = (input: string): string => {
	const trimmed = input.trim();
	try {
		let url: URL;
		// プロトコルが含まれている場合はURLとしてパース
		if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
			url = new URL(trimmed);
		} else {
			// ドメインのみの場合は https:// を付けてパース
			url = new URL(`https://${trimmed}`);
		}
		// パスが含まれる場合はパスも保持する（/katsuya など）
		const pathname = url.pathname === "/" ? "" : url.pathname;
		return url.hostname + pathname;
	} catch {
		return trimmed;
	}
};
