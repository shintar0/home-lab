import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { children } from "../../db/schema/growth.js";

export const childContentSchema = createInsertSchema(children)
	.omit({
		id: true,
		created_at: true,
		updated_at: true,
	})
	.extend({
		birth_date: z.coerce.date(),
		sex: z.enum(["male", "female"]),
	});
