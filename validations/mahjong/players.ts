import { createInsertSchema } from "drizzle-zod";
import { players } from "../../db/schema/mahjong.js";

export const playerContentSchema = createInsertSchema(players).omit({
	id: true,
	created_at: true,
	updated_at: true,
});
