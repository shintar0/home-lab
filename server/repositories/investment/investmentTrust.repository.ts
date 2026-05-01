import { investmentTrusts } from "../../../db/schema/investment.js";
import type { InvestmentTrust } from "../../../types/investment.js";

type DbType = typeof import("../../db.js").db;

export interface InvestmentTrustRepository {
	findAll(): Promise<InvestmentTrust[]>;
}

export const createInvestmentTrustRepository = (
	db: DbType,
): InvestmentTrustRepository => ({
	findAll: async () => {
		return await db.select().from(investmentTrusts);
	},
});
