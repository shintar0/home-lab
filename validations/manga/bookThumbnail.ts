import { z } from "zod";

/** 単行本サムネイル登録のリクエストボディスキーマ */
export const mangaBookThumbnailCreateBodySchema = z.object({
	// base64エンコードされた画像データ
	thumbnail: z.string().min(1),
});

export type MangaBookThumbnailCreateInput = z.infer<
	typeof mangaBookThumbnailCreateBodySchema
>;
