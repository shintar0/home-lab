import { z } from "zod";

/** Base64画像またはhttps URLとして有効かチェック */
const iconSchema = z
	.string()
	.refine(
		(v) => {
			if (v.startsWith("data:")) return true;
			try {
				const u = new URL(v);
				return u.protocol === "http:" || u.protocol === "https:";
			} catch {
				return false;
			}
		},
		{ message: "有効なURL または data: URLを指定してください" },
	)
	.optional()
	.nullable();

/** チェーン店作成・更新のリクエストボディスキーマ */
export const chainStoreBodySchema = z.object({
	name: z.string().min(1),
	icon: iconSchema,
	// 付けるタグのID一覧（タグは事前に POST /chain/tags で作成しておく）
	tag_ids: z.array(z.number().int().positive()).optional().nullable(),
});

export type ChainStoreBodyInput = z.infer<typeof chainStoreBodySchema>;
