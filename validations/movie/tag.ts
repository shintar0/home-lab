import { z } from "zod";

/** タグ作成のリクエストボディスキーマ */
export const movieTagCreateBodySchema = z.object({
	name: z.string().min(1).max(50),
});

/** 動画へのタグ付けリクエストボディスキーマ */
export const movieTagAttachBodySchema = z.object({
	tag_id: z.number().int().positive(),
});

export type MovieTagCreateInput = z.infer<typeof movieTagCreateBodySchema>;
export type MovieTagAttachInput = z.infer<typeof movieTagAttachBodySchema>;
