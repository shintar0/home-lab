import { createInsertSchema } from "drizzle-zod";
import z from "zod";
import { matches } from "../../db/schema/mahjong.js";

export const matchContentSchema = createInsertSchema(matches)
	.omit({
		id: true,
		created_at: true,
		updated_at: true,
	})
	.extend({
		played_at: z.coerce.date(),
		name: z
			.string()
			.nullish()
			.transform((v) => v ?? null),
		location: z
			.string()
			.nullish()
			.transform((v) => v ?? null),
		// 4麻または3麻のみ許可
		match_type: z.union([z.literal(3), z.literal(4)]).default(4),
		// DBのデフォルト値に合わせてデフォルトを設定
		game_fee: z.number().int().default(0),
		fly_threshold: z.number().int().default(0),
		rate: z.number().int().default(50),
		chip_rate: z.number().int().default(100),
		uma_type: z.enum(["none", "10-20"]).default("10-20"),
		bottom_uma: z.number().int().default(0),
		// 参加プレーヤーのID（3〜4人）
		player_ids: z.array(z.number().int().positive()).min(3).max(4),
		// プレーヤーごとのチップ枚数（player_idsと順序対応）
		chips: z.array(z.number().int()).optional().default([]),
	});
