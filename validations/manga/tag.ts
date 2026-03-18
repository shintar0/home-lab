import { z } from "zod";

/** タグ作成のリクエストボディスキーマ */
export const mangaTagCreateBodySchema = z.object({
	name: z.string().min(1).max(50),
});

/** 漫画へのタグ付けリクエストボディスキーマ */
export const mangaTagAttachBodySchema = z.object({
	tag_id: z.number().int().positive(),
});

/** タグ一覧取得のクエリパラメータスキーマ（表示モードで絞り込み） */
export const mangaTagQuerySchema = z.object({
	// hidden=true のとき隠し漫画に付いたタグのみ返す（デフォルト: false）
	hidden: z
		.string()
		.optional()
		.transform((v) => v === "true"),
	// super_secret=true のときスーパーシークレット漫画に付いたタグのみ返す（デフォルト: false）
	super_secret: z
		.string()
		.optional()
		.transform((v) => v === "true"),
});

export type MangaTagCreateInput = z.infer<typeof mangaTagCreateBodySchema>;
export type MangaTagAttachInput = z.infer<typeof mangaTagAttachBodySchema>;
export type MangaTagQueryInput = z.infer<typeof mangaTagQuerySchema>;
