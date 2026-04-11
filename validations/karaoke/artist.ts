import { z } from "zod";

/** アーティスト作成のリクエストボディスキーマ */
export const karaokeArtistCreateBodySchema = z.object({
	name: z.string().min(1).max(255),
});

export type KaraokeArtistCreateInput = z.infer<
	typeof karaokeArtistCreateBodySchema
>;
