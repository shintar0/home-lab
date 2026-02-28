import { z } from "zod";

/** ブックマーク作成のリクエストボディスキーマ（urlのみ必須） */
export const bookmarkCreateBodySchema = z.object({
	url: z.string().url(),
	// フロントエンドがタグなし時に null を送るケースを許容
	tags: z.array(z.string()).optional().nullable(),
	// 隠しブックマークとして作成するか（デフォルト: false）
	hidden: z.boolean().optional().default(false),
});

/** ブックマーク更新のリクエストボディスキーマ（タイトル編集可） */
export const bookmarkUpdateBodySchema = z.object({
	url: z.string().url(),
	title: z.string().optional().nullable(),
	thumbnail_url: z.string().url().optional().nullable(),
	// フロントエンドがタグなし時に null を送るケースを許容
	tags: z.array(z.string()).optional().nullable(),
	hidden: z.boolean().optional(),
});

/** ブックマーク一覧取得のクエリパラメータスキーマ */
export const bookmarkQuerySchema = z.object({
	// hidden=true のとき隠しブックマークのみ返す（デフォルト: false）
	hidden: z
		.string()
		.optional()
		.transform((v) => v === "true"),
});

export type BookmarkCreateInput = z.infer<typeof bookmarkCreateBodySchema>;
export type BookmarkUpdateInput = z.infer<typeof bookmarkUpdateBodySchema>;
export type BookmarkQueryInput = z.infer<typeof bookmarkQuerySchema>;
