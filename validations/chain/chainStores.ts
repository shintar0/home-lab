import { z } from "zod";
import { normalizeDomain } from "./normalizeDomain.js";

export { normalizeDomain };

/** チェーン店作成・更新のリクエストボディスキーマ */
export const chainStoreBodySchema = z.object({
	name: z.string().min(1),
	// ドメイン（例: www.hama-sushi.co.jp, www.arclandservice.co.jp/katsuya）。
	// URLが入力された場合はプロトコルを除いた形式に正規化する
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
