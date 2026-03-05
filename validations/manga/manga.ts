import { z } from "zod";

/** 漫画登録のリクエストボディスキーマ */
export const mangaCreateBodySchema = z.object({
	title: z.string().min(1),
	// R2上のフォルダパス（例: manga/12345/）
	r2_prefix: z.string().min(1),
	page_count: z.number().int().positive(),
	// サムネイル画像のR2キー（省略可）
	thumbnail_key: z.string().optional().nullable(),
	// 隠しフラグ（認証後のみ表示、デフォルト: false）
	hidden: z.boolean().optional().default(false),
	// スーパーシークレットフラグ（専用暗証番号での認証後のみ表示、デフォルト: false）
	super_secret: z.boolean().optional().default(false),
});

/** 漫画更新のリクエストボディスキーマ */
export const mangaUpdateBodySchema = z.object({
	title: z.string().min(1).optional(),
	r2_prefix: z.string().min(1).optional(),
	page_count: z.number().int().positive().optional(),
	thumbnail_key: z.string().optional().nullable(),
	hidden: z.boolean().optional(),
	super_secret: z.boolean().optional(),
});

/** 漫画一覧取得のクエリパラメータスキーマ */
export const mangaQuerySchema = z.object({
	// hidden=true のとき隠し漫画のみ返す（デフォルト: false）
	hidden: z
		.string()
		.optional()
		.transform((v) => v === "true"),
	// super_secret=true のときスーパーシークレット漫画のみ返す（デフォルト: false）
	super_secret: z
		.string()
		.optional()
		.transform((v) => v === "true"),
	// tag_id=X のとき指定タグが付いた漫画のみ返す
	tag_id: z
		.string()
		.optional()
		.transform((v) => (v ? Number(v) : undefined)),
});

export type MangaCreateInput = z.infer<typeof mangaCreateBodySchema>;
export type MangaUpdateInput = z.infer<typeof mangaUpdateBodySchema>;
export type MangaQueryInput = z.infer<typeof mangaQuerySchema>;

/** 漫画アップロード用署名付きURL発行のリクエストボディスキーマ */
export const mangaPresignBodySchema = z.object({
	// R2上のフォルダパス（例: manga/uuid/）
	r2_prefix: z.string().min(1),
	// アップロードするページ数
	page_count: z.number().int().positive(),
});

export type MangaPresignInput = z.infer<typeof mangaPresignBodySchema>;
