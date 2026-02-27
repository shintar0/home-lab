import { createInsertSchema } from "drizzle-zod";
import { genres } from "../../db/schema/anniversary.js";

// ジャンルの登録・更新用バリデーションスキーマ
export const genreContentSchema = createInsertSchema(genres).omit({
	id: true,
	created_at: true,
	updated_at: true,
});
