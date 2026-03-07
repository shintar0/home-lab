import { z } from "zod";

/** サムネイル生成リクエストのボディスキーマ */
export const movieThumbnailCreateBodySchema = z.object({
	// サムネイルとして使用する秒数（小数点対応）
	source_sec: z.number().min(0),
	// 余白の入れ方向（pillarbox=左右余白／letterbox=上下余白）
	crop_position: z.enum(["pillarbox", "letterbox"]).default("pillarbox"),
});

export type MovieThumbnailCreateInput = z.infer<
	typeof movieThumbnailCreateBodySchema
>;
