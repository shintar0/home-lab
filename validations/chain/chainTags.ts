import { z } from "zod";

/** チェーン店タグ作成のリクエストボディスキーマ */
export const chainTagBodySchema = z.object({
	name: z.string().min(1).max(50),
});

export type ChainTagBodyInput = z.infer<typeof chainTagBodySchema>;
