import { z } from "zod";

/** サムネイル生成リクエストのボディスキーマ */
export const mangaThumbnailCreateBodySchema = z.object({
	// サムネイルとして使用するページ番号（1始まり）
	source_page: z.number().int().positive(),
});

export type MangaThumbnailCreateInput = z.infer<
	typeof mangaThumbnailCreateBodySchema
>;
