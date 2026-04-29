import type { Request, Response } from "express";
import { analyticsPeriodSchema } from "../../../validations/golf/analytics.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createAnalyticsRepository } from "../../repositories/golf/analytics.repository.js";
import { getAnalytics } from "../../services/golf/analytics.service.js";

/**
 * [GET /api/golf/analytics] ゴルフ分析データ取得
 * クエリパラメータ:
 *   - period: 分析期間（last_6_months | last_1_year | last_5_rounds | last_10_rounds | all）
 */
export const getGolfAnalytics = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = analyticsPeriodSchema.safeParse(req.query);
	if (!params.success) {
		throw new BadRequestError("Invalid period parameter");
	}
	const repo = createAnalyticsRepository(db);
	const analytics = await getAnalytics(params.data.period, repo);
	res.json(analytics);
};
