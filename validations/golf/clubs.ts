import { createInsertSchema } from "drizzle-zod";
import z from "zod";
import { clubs } from "../../db/schema/golf.js";

export const clubContentSchema = createInsertSchema(clubs)
	.omit({
		id: true,
		created_at: true,
		updated_at: true,
	})
	.extend({
		address: z
			.string()
			.nullish()
			.transform((v) => v ?? null),
		latitude: z
			.number()
			.nullish()
			.transform((v) => v ?? null),
		longitude: z
			.number()
			.nullish()
			.transform((v) => v ?? null),
		// visited は省略時 false をデフォルト値として扱う
		visited: z
			.boolean()
			.optional()
			.transform((v) => v ?? false),
	});
