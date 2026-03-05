import { z } from "zod";

/** タグ作成のリクエストボディスキーマ */
export const mangaTagCreateBodySchema = z.object({
	name: z.string().min(1).max(50),
});

/** 漫画へのタグ付けリクエストボディスキーマ */
export const mangaTagAttachBodySchema = z.object({
	tag_id: z.number().int().positive(),
});

export type MangaTagCreateInput = z.infer<typeof mangaTagCreateBodySchema>;
export type MangaTagAttachInput = z.infer<typeof mangaTagAttachBodySchema>;
