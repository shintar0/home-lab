import { z } from "zod";

/** http/https URL または data: URL として有効かチェック */
const thumbnailUrlSchema = z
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

/** ブックマーク作成のリクエストボディスキーマ（urlのみ必須） */
export const bookmarkCreateBodySchema = z.object({
	url: z.string().url(),
	// 付けるタグのID一覧（タグは事前に POST /bookmarks/tags で作成しておく）
	tag_ids: z.array(z.number().int().positive()).optional().nullable(),
	// 隠しブックマークとして作成するか（デフォルト: false）
	hidden: z.boolean().optional().default(false),
	// クライアント側で取得済みのタイトル・サムネイル（サーバー取得のフォールバックとして使用）
	title: z.string().optional().nullable(),
	thumbnail_url: thumbnailUrlSchema,
});

/** ブックマーク更新のリクエストボディスキーマ（タイトル編集可） */
export const bookmarkUpdateBodySchema = z.object({
	url: z.string().url(),
	title: z.string().optional().nullable(),
	thumbnail_url: thumbnailUrlSchema,
	// タグのID一覧（全置換）
	tag_ids: z.array(z.number().int().positive()).optional().nullable(),
	hidden: z.boolean().optional(),
});

/** ブックマーク一覧取得のクエリパラメータスキーマ */
export const bookmarkQuerySchema = z.object({
	// hidden=true のとき隠しブックマークのみ返す（デフォルト: false）
	hidden: z
		.string()
		.optional()
		.transform((v) => v === "true"),
	// tag_id=X のとき指定タグが付いたブックマークのみ返す
	tag_id: z
		.string()
		.optional()
		.transform((v) => (v ? Number(v) : undefined)),
});

export type BookmarkCreateInput = z.infer<typeof bookmarkCreateBodySchema>;
export type BookmarkUpdateInput = z.infer<typeof bookmarkUpdateBodySchema>;
export type BookmarkQueryInput = z.infer<typeof bookmarkQuerySchema>;
