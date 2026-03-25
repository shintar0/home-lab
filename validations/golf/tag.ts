import { z } from "zod";

/** タグ作成のリクエストボディスキーマ */
export const clubTagCreateBodySchema = z.object({
	name: z.string().min(1).max(50),
});

/** ゴルフ場へのタグ付けリクエストボディスキーマ */
export const clubTagAttachBodySchema = z.object({
	tag_id: z.number().int().positive(),
});

export type ClubTagCreateInput = z.infer<typeof clubTagCreateBodySchema>;
export type ClubTagAttachInput = z.infer<typeof clubTagAttachBodySchema>;
