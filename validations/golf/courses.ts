import { createInsertSchema } from "drizzle-zod";
import z from "zod";
import { courses } from "../../db/schema/golf.js";

export const courseContentSchema = createInsertSchema(courses)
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
	});
