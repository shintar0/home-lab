import { createInsertSchema } from "drizzle-zod";
import z from "zod";
import { practiceNotes } from "../../db/schema/golf.js";

export const practiceNoteBodySchema = createInsertSchema(practiceNotes)
	.omit({
		id: true,
		created_at: true,
		updated_at: true,
	})
	.extend({
		// 本文はオプション（省略時は空文字）
		content: z.string().optional().default(""),
		// practiced_at はYYYY-MM-DD形式の文字列
		practiced_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, {
			message: "practiced_at must be in YYYY-MM-DD format",
		}),
	});
