import { z } from "zod";

/** タグ作成のリクエストボディスキーマ */
export const clubTagCreateBodySchema = z.object({
	name: z.string().min(1).max(50),
});

/** ゴルフ場へのタグ付けリクエストボディスキーマ */
export const clubTagAttachBodySchema = z.object({
	tag_id: z.number().int().positive(),
});

/** タグIDのみのルートパラメータスキーマ */
export const tagIdParamSchema = z.object({
	tagId: z.coerce.number().int().positive(),
});

/** :id と :tagId を両方持つルートパラメータスキーマ */
export const idAndTagIdParamSchema = z.object({
	id: z.coerce.number().int().positive(),
	tagId: z.coerce.number().int().positive(),
});

export type ClubTagCreateInput = z.infer<typeof clubTagCreateBodySchema>;
export type ClubTagAttachInput = z.infer<typeof clubTagAttachBodySchema>;
