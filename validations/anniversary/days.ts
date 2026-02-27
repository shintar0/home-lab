import { createInsertSchema } from "drizzle-zod";
import { days } from "../../db/schema/anniversary.js";

// 記念日の登録・更新用バリデーションスキーマ
export const dayContentSchema = createInsertSchema(days).omit({
	id: true,
	created_at: true,
	updated_at: true,
});
