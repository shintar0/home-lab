import { z } from "zod";

/**
 * 標準発育値一覧取得のクエリパラメータスキーマ
 * sex: 性別フィルタ（省略時は両性別を返す）
 */
export const standardGrowthDataQuerySchema = z.object({
	sex: z.enum(["male", "female"]).optional(),
});
