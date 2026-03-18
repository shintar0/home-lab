import { z } from "zod";

/** タグ作成のリクエストボディスキーマ */
export const bookmarkTagCreateBodySchema = z.object({
	name: z.string().min(1).max(50),
});

/** ブックマークへのタグ付けリクエストボディスキーマ */
export const bookmarkTagAttachBodySchema = z.object({
	tag_id: z.number().int().positive(),
});

/** タグ一覧取得のクエリパラメータスキーマ（表示モードで絞り込み） */
export const bookmarkTagQuerySchema = z.object({
	// hidden=true のとき隠しブックマークに付いたタグのみ返す（デフォルト: false）
	hidden: z
		.string()
		.optional()
		.transform((v) => v === "true"),
});

export type BookmarkTagCreateInput = z.infer<
	typeof bookmarkTagCreateBodySchema
>;
export type BookmarkTagAttachInput = z.infer<
	typeof bookmarkTagAttachBodySchema
>;
export type BookmarkTagQueryInput = z.infer<typeof bookmarkTagQuerySchema>;
