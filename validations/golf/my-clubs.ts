import { createInsertSchema } from "drizzle-zod";
import z from "zod";
import { myClubs } from "../../db/schema/golf.js";

export const myClubContentSchema = createInsertSchema(myClubs)
	.omit({
		id: true,
		created_at: true,
		updated_at: true,
	})
	.extend({
		// 製品名はオプション
		product_name: z
			.string()
			.nullish()
			.transform((v) => v ?? null),
		// ロフト角はオプション
		loft_angle: z
			.number()
			.positive()
			.nullish()
			.transform((v) => v ?? null),
	});
