import { createInsertSchema } from "drizzle-zod";
import z from "zod";
import { histories } from "../db/schema/recipe.js";

export const historyContentSchema = createInsertSchema(histories)
	.omit({
		id: true,
		created_at: true,
		updated_at: true,
	})
	.extend({
		menu_id: z.number(),
		ate_at: z.coerce.date(),
		note: z.string().nullable(),
	});
