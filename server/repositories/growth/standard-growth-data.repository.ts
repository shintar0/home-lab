import { eq } from "drizzle-orm";
import { standardGrowthData } from "../../../db/schema/growth.js";
import type { StandardGrowthData } from "../../../types/growth.js";

type DbType = typeof import("../../db.js").db;

export interface StandardGrowthDataRepository {
	findAll(): Promise<StandardGrowthData[]>;
	findBySex(sex: "male" | "female"): Promise<StandardGrowthData[]>;
}

export const createStandardGrowthDataRepository = (
	db: DbType,
): StandardGrowthDataRepository => ({
	findAll: async () => {
		return await db
			.select()
			.from(standardGrowthData)
			.orderBy(standardGrowthData.sex, standardGrowthData.age_months);
	},

	findBySex: async (sex) => {
		return await db
			.select()
			.from(standardGrowthData)
			.where(eq(standardGrowthData.sex, sex))
			.orderBy(standardGrowthData.age_months);
	},
});
