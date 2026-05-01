import { z } from "zod";

/**
 * ドメイン文字列をhostnameに正規化するヘルパー
 * - `https://www.example.com/path` → `www.example.com`
 * - `www.example.com` → `www.example.com`
 */
const normalizeDomain = (input: string): string => {
	const trimmed = input.trim();
	try {
		// プロトコルが含まれている場合はURLとしてパース
		if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
			return new URL(trimmed).hostname;
		}
		// ドメインのみの場合は https:// を付けてパース
		return new URL(`https://${trimmed}`).hostname;
	} catch {
		return trimmed;
	}
};

/** チェーン店作成・更新のリクエストボディスキーマ */
export const chainStoreBodySchema = z.object({
	name: z.string().min(1),
	// ドメイン（例: www.hama-sushi.co.jp）。URLが入力された場合はhostnameに正規化する
	domain: z
		.string()
		.trim()
		.min(1)
		.transform(normalizeDomain)
		.optional()
		.nullable(),
	// 付けるタグのID一覧（タグは事前に POST /chain/tags で作成しておく）
	tag_ids: z.array(z.number().int().positive()).optional().nullable(),
});

export type ChainStoreBodyInput = z.infer<typeof chainStoreBodySchema>;
