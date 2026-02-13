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
	});
