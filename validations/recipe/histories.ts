import { createInsertSchema } from "drizzle-zod";
import z from "zod";
import { histories } from "../../db/schema/recipe.js";

export const historyContentSchema = createInsertSchema(histories)
	.omit({
		id: true,
		created_at: true,
		updated_at: true,
	})
	.extend({
		menu_id: z.number(),
		store_id: z
			.number()
			.nullish()
			.transform((v) => v ?? null),
		ate_at: z.coerce.date(),
		note: z
			.string()
			.nullish()
			.transform((v) => v ?? null),
	});
