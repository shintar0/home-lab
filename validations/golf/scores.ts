import { createInsertSchema } from "drizzle-zod";
import { scores } from "../../db/schema/golf.js";

export const scoreContentSchema = createInsertSchema(scores).omit({
	id: true,
	created_at: true,
	updated_at: true,
});
