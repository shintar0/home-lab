import { eq } from "drizzle-orm";
import { standardGrowthData } from "../../../db/schema/growth.js";
import type { StandardGrowthData } from "../../../types/growth.js";

/**
 * [一覧取得] 標準発育値を取得（sexでフィルタリング可能）
 * @param sex 性別（省略時は両性別を返す）
 * @param db Drizzle ORMのDBインスタンス
 * @returns 標準発育値の配列
 */
export const getStandardGrowthData = async (
	sex: "male" | "female" | undefined,
	db: typeof import("../../db.js").db,
): Promise<StandardGrowthData[]> => {
	if (sex !== undefined) {
		return await db
			.select()
			.from(standardGrowthData)
			.where(eq(standardGrowthData.sex, sex))
			.orderBy(standardGrowthData.age_months);
	}
	return await db
		.select()
		.from(standardGrowthData)
		.orderBy(standardGrowthData.sex, standardGrowthData.age_months);
};
