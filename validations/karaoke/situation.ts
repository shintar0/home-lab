import { z } from "zod";

/** シチュエーション作成のリクエストボディスキーマ */
export const karaokeSituationCreateBodySchema = z.object({
	name: z.string().min(1).max(50),
});

/** 曲へのシチュエーション付けリクエストボディスキーマ */
export const karaokeSituationAttachBodySchema = z.object({
	situation_id: z.number().int().positive(),
});

export type KaraokeSituationCreateInput = z.infer<
	typeof karaokeSituationCreateBodySchema
>;
export type KaraokeSituationAttachInput = z.infer<
	typeof karaokeSituationAttachBodySchema
>;
