import { createInsertSchema } from "drizzle-zod";
import z from "zod";
import { itemCategories } from "../../db/schema/money.js";
import type { ItemCategoryQueryParams } from "../../types/money.js";

export const itemCategoryContentSchema = createInsertSchema(
	itemCategories,
).omit({
	id: true,
	created_at: true,
	updated_at: true,
});

export const itemCategoryQueryParamsSchema = z.object({
	search: z
		.string()
		.nullable()
		.optional()
		.transform((v) => v || null),
	category_id: z
		.preprocess(
			(v) => (v === "" ? null : v),
			z.coerce.number().int().positive().nullable().optional(),
		)
		.transform((v) => v ?? null),
	limit: z
		.preprocess(
			(v) => (v === "" ? null : v),
			z.coerce.number().int().positive().nullable().optional(),
		)
		.transform((v) => v ?? null),
}) as z.ZodType<ItemCategoryQueryParams>;
