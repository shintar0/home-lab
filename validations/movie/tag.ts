import { z } from "zod";

/** タグ作成のリクエストボディスキーマ */
export const movieTagCreateBodySchema = z.object({
	name: z.string().min(1).max(50),
});

/** 動画へのタグ付けリクエストボディスキーマ */
export const movieTagAttachBodySchema = z.object({
	tag_id: z.number().int().positive(),
});

/** タグ一覧取得のクエリパラメータスキーマ（表示モードで絞り込み） */
export const movieTagQuerySchema = z.object({
	// hidden=true のとき隠し動画に付いたタグのみ返す（デフォルト: false）
	hidden: z
		.string()
		.optional()
		.transform((v) => v === "true"),
	// super_secret=true のときスーパーシークレット動画に付いたタグのみ返す（デフォルト: false）
	super_secret: z
		.string()
		.optional()
		.transform((v) => v === "true"),
});

export type MovieTagCreateInput = z.infer<typeof movieTagCreateBodySchema>;
export type MovieTagAttachInput = z.infer<typeof movieTagAttachBodySchema>;
export type MovieTagQueryInput = z.infer<typeof movieTagQuerySchema>;
