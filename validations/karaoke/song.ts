import { z } from "zod";

/** 歌唱難易度の値 */
const difficultySchema = z.enum(["easy", "normal", "hard"]);

/** 習熟度の値 */
const proficiencySchema = z.enum(["owned", "almost", "vague"]);

/** 曲登録のリクエストボディスキーマ */
export const karaokeCreateBodySchema = z.object({
	title: z.string().min(1),
	// アーティストID（必須）
	artist_id: z.number().int().positive(),
	// base64形式のサムネイル画像（任意）
	thumbnail: z.string().optional().nullable(),
	difficulty: difficultySchema,
	proficiency: proficiencySchema,
	has_sung: z.boolean().optional().default(false),
	// 歌えるか（省略時は true = 歌える）
	// false を送信するのは、練習した結果「歌えない」と判定した場合のみ
	can_sing: z.boolean().optional().default(true),
	// キーシフト（-12〜+12、省略時は 0 = 原曲キー。-12は1オクターブ下げ）
	key_shift: z.number().int().min(-12).max(12).optional().default(0),
	// 付与するシチュエーションIDの配列（省略時は空配列）
	situation_ids: z.array(z.number().int().positive()).optional().default([]),
});

/** 曲更新のリクエストボディスキーマ */
export const karaokeUpdateBodySchema = z.object({
	title: z.string().min(1).optional(),
	artist_id: z.number().int().positive().optional(),
	thumbnail: z.string().optional().nullable(),
	difficulty: difficultySchema.optional(),
	proficiency: proficiencySchema.optional(),
	has_sung: z.boolean().optional(),
	// 歌えるか（false = 歌えない判定済み）
	can_sing: z.boolean().optional(),
	// キーシフト（-12〜+12、-12は1オクターブ下げ）
	key_shift: z.number().int().min(-12).max(12).optional(),
});

/** 曲一覧取得のクエリパラメータスキーマ */
export const karaokeQuerySchema = z.object({
	// situation_id=X のとき指定シチュエーションが付いた曲のみ返す
	situation_id: z
		.string()
		.optional()
		.transform((v) => (v ? Number(v) : undefined)),
	// artist_id=X のとき指定アーティストの曲のみ返す
	artist_id: z
		.string()
		.optional()
		.transform((v) => (v ? Number(v) : undefined)),
});

export type KaraokeCreateInput = z.infer<typeof karaokeCreateBodySchema>;
export type KaraokeUpdateInput = z.infer<typeof karaokeUpdateBodySchema>;
export type KaraokeQueryInput = z.infer<typeof karaokeQuerySchema>;
