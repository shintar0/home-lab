import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { days } from "../../db/schema/anniversary.js";

// 記念日の登録・更新用バリデーションスキーマ
export const dayContentSchema = createInsertSchema(days, {
	// 繰り返し種別: yearly（毎年）/ monthly（毎月）/ none（繰り返しなし）
	repeat_type: z.enum(["yearly", "monthly", "none"]).nullable().optional(),
	// 種別: anniversary（記念日）/ memory（思い出）
	event_type: z.enum(["anniversary", "memory"]).default("anniversary"),
}).omit({
	id: true,
	created_at: true,
	updated_at: true,
});
