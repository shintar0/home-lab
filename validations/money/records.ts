import { createInsertSchema } from "drizzle-zod";
import z from "zod";
import { records } from "../../db/schema/money.js";

export const recordContentSchema = createInsertSchema(records)
	.omit({
		id: true,
		created_at: true,
		updated_at: true,
	})
	.extend({
		evented_at: z.coerce.date(),
	});
