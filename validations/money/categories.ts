import { createInsertSchema } from "drizzle-zod";
import z from "zod";
import { categories } from "../../db/schema/money.js";

export const categoryContentSchema = createInsertSchema(categories)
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
		weight: z
			.number()
			.int()
			.optional()
			.transform((v) => v ?? 0),
	});
