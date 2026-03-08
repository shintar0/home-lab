import z from "zod";

// ゲームスコアの1行分（点数のみ）
const gameScoreItemSchema = z.object({
	player_id: z.number().int().positive(),
	score: z.number().int(), // 点数（マイナスも許可）
});

// ゲーム作成スキーマ
export const gameContentSchema = z.object({
	match_id: z.number().int().positive(),
	scores: z.array(gameScoreItemSchema).min(3).max(4),
});

// ゲーム更新スキーマ（スコアのみ更新可能）
export const gameUpdateSchema = z.object({
	scores: z.array(gameScoreItemSchema).min(3).max(4),
});
