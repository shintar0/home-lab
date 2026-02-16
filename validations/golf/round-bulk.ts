import { z } from "zod";

/**
 * ラウンド一括登録用のスキーマ
 * - ゴルフ場: 既存のclub_idを指定 or 新規のclub情報を指定
 * - コース: 既存のcourse_idsを指定 or 新規のcourse情報を指定（ホール情報含む）
 * - ラウンド: played_at
 * - スコア: オプション（ラウンド前の場合は省略可能）
 */

// 新規ホール情報
const newHoleSchema = z.object({
	hole_number: z.number().int().positive().max(18),
	par: z.number().int().min(3).max(6),
});

// 新規コース情報（ホール情報含む）
const newCourseSchema = z.object({
	name: z.string().min(1),
	hole_count: z.number().int().min(1).max(18).default(9),
	holes: z.array(newHoleSchema).min(1).max(18),
});

// 新規ゴルフ場情報
const newClubSchema = z.object({
	name: z.string().min(1),
	address: z.string().optional(),
	latitude: z.number().optional(),
	longitude: z.number().optional(),
});

// コース指定（既存 or 新規）
const courseInputSchema = z.union([
	z.object({
		type: z.literal("existing"),
		course_id: z.number().int().positive(),
		pars: z.array(newHoleSchema).optional(),
	}),
	newCourseSchema.extend({
		type: z.literal("new"),
	}),
]);

// スコア情報（オプション）
const scoreInputSchema = z.object({
	hole_id: z.number().int().positive(),
	strokes: z.number().int().positive(),
	putters: z.number().int().min(0),
});

// ゴルフ場指定（既存 or 新規）
const clubInputSchema = z.union([
	z.object({
		type: z.literal("existing"),
		club_id: z.number().int().positive(),
	}),
	newClubSchema.extend({
		type: z.literal("new"),
	}),
]);

// ラウンド一括登録リクエスト
export const roundBulkCreateSchema = z.object({
	played_at: z.coerce.date(),
	club: clubInputSchema,
	courses: z.array(courseInputSchema).min(1).max(2),
	scores: z.array(scoreInputSchema).optional(),
});

export type RoundBulkCreateInput = z.infer<typeof roundBulkCreateSchema>;

// 更新時も登録時と同じ完全な入力を受け付ける
export const roundBulkUpdateSchema = roundBulkCreateSchema;

export type RoundBulkUpdateInput = z.infer<typeof roundBulkUpdateSchema>;
