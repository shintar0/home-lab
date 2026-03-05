import { z } from "zod";

/** サムネイル生成リクエストのボディスキーマ */
export const movieThumbnailCreateBodySchema = z.object({
	// サムネイルとして使用する秒数（小数点対応）
	source_sec: z.number().min(0),
});

export type MovieThumbnailCreateInput = z.infer<
	typeof movieThumbnailCreateBodySchema
>;
