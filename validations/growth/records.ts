import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { records } from "../../db/schema/growth.js";

export const recordContentSchema = createInsertSchema(records)
	.omit({
		id: true,
		created_at: true,
		updated_at: true,
	})
	.extend({
		record_date: z.coerce.date(),
		// 身長・体重はどちらか一方のみでも登録可能
		height: z
			.number()
			.nullable()
			.optional()
			.transform((v) => v ?? null),
		weight: z
			.number()
			.nullable()
			.optional()
			.transform((v) => v ?? null),
	})
	.refine((data) => data.height != null || data.weight != null, {
		message: "height または weight のどちらかは必須です",
	});

export const childIdParamSchema = z
	.object({
		child_id: z.coerce.number().int().positive(),
	})
	.extend({
		child_id: z.coerce
			.number()
			.int()
			.positive()
			.nullable()
			.optional()
			.transform((v) => v ?? undefined),
	});
