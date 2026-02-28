import { z } from "zod";

/** 漫画登録のリクエストボディスキーマ */
export const mangaCreateBodySchema = z.object({
	title: z.string().min(1),
	// R2上のフォルダパス（例: manga/12345/）
	r2_prefix: z.string().min(1),
	page_count: z.number().int().positive(),
	// サムネイル画像のR2キー（省略可）
	thumbnail_key: z.string().optional().nullable(),
});

/** 漫画更新のリクエストボディスキーマ */
export const mangaUpdateBodySchema = z.object({
	title: z.string().min(1).optional(),
	r2_prefix: z.string().min(1).optional(),
	page_count: z.number().int().positive().optional(),
	thumbnail_key: z.string().optional().nullable(),
});

export type MangaCreateInput = z.infer<typeof mangaCreateBodySchema>;
export type MangaUpdateInput = z.infer<typeof mangaUpdateBodySchema>;

/** 漫画アップロード用署名付きURL発行のリクエストボディスキーマ */
export const mangaPresignBodySchema = z.object({
	// R2上のフォルダパス（例: manga/uuid/）
	r2_prefix: z.string().min(1),
	// アップロードするページ数
	page_count: z.number().int().positive(),
});

export type MangaPresignInput = z.infer<typeof mangaPresignBodySchema>;
