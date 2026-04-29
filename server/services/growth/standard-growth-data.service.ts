import type { StandardGrowthData } from "../../../types/growth.js";
import type { StandardGrowthDataRepository } from "../../repositories/growth/standard-growth-data.repository.js";

/**
 * [一覧取得] 標準発育値を取得（sexでフィルタリング可能）
 * @param sex 性別（省略時は両性別を返す）
 * @param repo StandardGrowthDataRepository
 * @returns 標準発育値の配列
 */
export const getStandardGrowthData = async (
	sex: "male" | "female" | undefined,
	repo: StandardGrowthDataRepository,
): Promise<StandardGrowthData[]> => {
	if (sex !== undefined) {
		return await repo.findBySex(sex);
	}
	return await repo.findAll();
};
