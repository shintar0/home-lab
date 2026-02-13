import { createInsertSchema } from "drizzle-zod";
import z from "zod";
import { settings } from "../../db/schema/common.js";

export const settingContentSchema = createInsertSchema(settings)
	.omit({
		created_at: true,
		updated_at: true,
	})
	.extend({
		key: z.string(),
		value: z
			.string()
			.nullish()
			.transform((v) => v ?? null),
	});
