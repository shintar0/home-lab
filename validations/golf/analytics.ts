import { z } from "zod";

/** 分析期間の絞り込みパラメータスキーマ */
export const analyticsPeriodSchema = z.object({
	period: z
		.enum([
			"last_6_months",
			"last_1_year",
			"last_5_rounds",
			"last_10_rounds",
			"all",
		])
		.default("all"),
});
