import { z } from "zod";

/** 作者登録のリクエストボディスキーマ */
export const mangaAuthorCreateBodySchema = z.object({
	name: z.string().min(1).max(255),
});

/** 作者更新のリクエストボディスキーマ */
export const mangaAuthorUpdateBodySchema = z.object({
	name: z.string().min(1).max(255),
});

export type MangaAuthorCreateInput = z.infer<
	typeof mangaAuthorCreateBodySchema
>;
export type MangaAuthorUpdateInput = z.infer<
	typeof mangaAuthorUpdateBodySchema
>;
