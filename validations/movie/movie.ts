import { z } from "zod";

/** 動画登録のリクエストボディスキーマ */
export const movieCreateBodySchema = z.object({
	title: z.string().min(1),
	// R2上のファイルパス（例: movie/12345.mp4）
	r2_key: z.string().min(1),
	// 動画の長さ（秒）省略可
	duration_sec: z.number().int().positive().optional().nullable(),
	// サムネイル画像のR2キー（省略可）
	thumbnail_key: z.string().optional().nullable(),
});

/** 動画更新のリクエストボディスキーマ */
export const movieUpdateBodySchema = z.object({
	title: z.string().min(1).optional(),
	r2_key: z.string().min(1).optional(),
	duration_sec: z.number().int().positive().optional().nullable(),
	thumbnail_key: z.string().optional().nullable(),
});

export type MovieCreateInput = z.infer<typeof movieCreateBodySchema>;
export type MovieUpdateInput = z.infer<typeof movieUpdateBodySchema>;
