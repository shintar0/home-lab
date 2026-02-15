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
		hole_count: z.number().int().min(1).optional().default(9),
	});
