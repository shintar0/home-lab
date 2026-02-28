import { createInsertSchema } from "drizzle-zod";
import z from "zod";
import { distanceNotes } from "../../db/schema/golf.js";

export const distanceNoteBodySchema = createInsertSchema(distanceNotes)
	.omit({
		id: true,
		created_at: true,
		updated_at: true,
	})
	.extend({
		// 詳細メモはオプション（省略時は空文字）
		content: z.string().optional().default(""),
		// yardsはnull許容の正の整数
		yards: z.number().int().positive().nullable().optional().default(null),
	});

// キーワード検索用クエリスキーマ
export const distanceNoteQuerySchema = z.object({
	q: z.string().optional(),
});
