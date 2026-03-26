import { z } from "zod";

/** サークル登録のリクエストボディスキーマ */
export const mangaCircleCreateBodySchema = z.object({
	name: z.string().min(1).max(255),
});

/** サークル更新のリクエストボディスキーマ */
export const mangaCircleUpdateBodySchema = z.object({
	name: z.string().min(1).max(255),
});

export type MangaCircleCreateInput = z.infer<
	typeof mangaCircleCreateBodySchema
>;
export type MangaCircleUpdateInput = z.infer<
	typeof mangaCircleUpdateBodySchema
>;
