import { createInsertSchema } from "drizzle-zod";
import z from "zod";
import { categoryGroups } from "../../db/schema/money.js";

export const categoryGroupContentSchema = createInsertSchema(categoryGroups)
	.omit({
		id: true,
		created_at: true,
		updated_at: true,
	})
	.extend({
		enabled: z
			.number()
			.optional()
			.transform((v) => v ?? 1),
		budget: z.number().int().nullable().optional().default(null),
	});
