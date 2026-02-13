import { createInsertSchema } from "drizzle-zod";
import z from "zod";
import { stores } from "../db/schema/recipe.js";

export const storeContentSchema = createInsertSchema(stores)
	.omit({
		id: true,
		created_at: true,
		updated_at: true,
	})
	.extend({
		address: z.string().nullable(),
		latitude: z.number().nullable(),
		longitude: z.number().nullable(),
	});
