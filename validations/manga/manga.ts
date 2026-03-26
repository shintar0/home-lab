import { z } from "zod";

/** 漫画登録のリクエストボディスキーマ */
export const mangaCreateBodySchema = z.object({
	title: z.string().min(1),
	// R2上のフォルダパス（例: manga/uuid/）
	r2_prefix: z.string().min(1),
	page_count: z.number().int().positive(),
	// 隠しフラグ（認証後のみ表示、デフォルト: false）
	hidden: z.boolean().optional().default(false),
	// スーパーシークレットフラグ（専用暗証番号での認証後のみ表示、デフォルト: false）
	super_secret: z.boolean().optional().default(false),
	// 付与するタグIDの配列（省略時は空配列）
	tag_ids: z.array(z.number().int().positive()).optional().default([]),
	// 紐付ける作者ID（省略可）
	author_id: z.number().int().positive().optional(),
	// 紐付けるサークルID（省略可）
	circle_id: z.number().int().positive().optional(),
	// 紐付ける単行本ID（省略可）
	book_id: z.number().int().positive().optional(),
});

/** 漫画更新のリクエストボディスキーマ */
export const mangaUpdateBodySchema = z.object({
	title: z.string().min(1).optional(),
	r2_prefix: z.string().min(1).optional(),
	page_count: z.number().int().positive().optional(),
	hidden: z.boolean().optional(),
	super_secret: z.boolean().optional(),
	// nullを許容して紐づけ解除も可能
	author_id: z.number().int().positive().nullable().optional(),
	circle_id: z.number().int().positive().nullable().optional(),
	book_id: z.number().int().positive().nullable().optional(),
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
