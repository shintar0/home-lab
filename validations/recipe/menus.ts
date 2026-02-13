import { createInsertSchema } from "drizzle-zod";
import { menus } from "../../db/schema/recipe.js";

export const menuContentSchema = createInsertSchema(menus).omit({
	id: true,
	created_at: true,
	updated_at: true,
});
