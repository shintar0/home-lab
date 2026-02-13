import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { records } from "../../db/schema/growth.js";

export const recordContentSchema = createInsertSchema(records)
	.omit({
		id: true,
		created_at: true,
		updated_at: true,
	})
	.extend({
		record_date: z.coerce.date(),
	});
