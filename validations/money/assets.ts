import { createInsertSchema } from "drizzle-zod";
import { assets } from "../../db/schema/money.js";

export const assetContentSchema = createInsertSchema(assets).omit({
	id: true,
	created_at: true,
	updated_at: true,
});
