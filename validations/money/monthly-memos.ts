import { createInsertSchema } from "drizzle-zod";
import { monthlyMemos } from "../../db/schema/money.js";

export const monthlyMemoContentSchema = createInsertSchema(monthlyMemos).omit({
	id: true,
	created_at: true,
	updated_at: true,
});
