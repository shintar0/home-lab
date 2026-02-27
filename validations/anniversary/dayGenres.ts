import { createInsertSchema } from "drizzle-zod";
import { dayGenres } from "../../db/schema/anniversary.js";

// 記念日とジャンルの紐付け登録・更新用バリデーションスキーマ
export const dayGenreContentSchema = createInsertSchema(dayGenres).omit({
	id: true,
	created_at: true,
	updated_at: true,
});
