import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { rounds } from "../../db/schema/golf.js";

export const roundContentSchema = createInsertSchema(rounds)
	.omit({
		id: true,
		created_at: true,
		updated_at: true,
	})
	.extend({
		played_at: z.coerce.date(),
		course_ids: z.array(z.number().int().positive()).min(1).max(2),
	});
