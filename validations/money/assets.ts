import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { assets } from "../../db/schema/money.js";

export const assetContentSchema = createInsertSchema(assets)
	.omit({
		id: true,
		created_at: true,
		updated_at: true,
	})
	.extend({
		locked: z.number().int().min(0).max(1).default(0),
	});

// ロック状態切り替え用スキーマ
export const lockContentSchema = z.object({
	year: z.number().int(),
	month: z.number().int().min(1).max(12),
	locked: z.number().int().min(0).max(1),
});
