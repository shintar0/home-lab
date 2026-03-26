import { z } from "zod";

/** 単行本登録のリクエストボディスキーマ */
export const mangaBookCreateBodySchema = z.object({
	name: z.string().min(1).max(255),
	author_id: z.number().int().positive().optional(),
	circle_id: z.number().int().positive().optional(),
});

/** 単行本更新のリクエストボディスキーマ */
export const mangaBookUpdateBodySchema = z.object({
	name: z.string().min(1).max(255).optional(),
	// nullを許容して紐づけ解除も可能
	author_id: z.number().int().positive().nullable().optional(),
	circle_id: z.number().int().positive().nullable().optional(),
});

export type MangaBookCreateInput = z.infer<typeof mangaBookCreateBodySchema>;
export type MangaBookUpdateInput = z.infer<typeof mangaBookUpdateBodySchema>;
