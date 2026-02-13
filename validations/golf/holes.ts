import { createInsertSchema } from "drizzle-zod";
import { holes } from "../../db/schema/golf.js";

export const holeContentSchema = createInsertSchema(holes).omit({
	id: true,
	created_at: true,
	updated_at: true,
});
