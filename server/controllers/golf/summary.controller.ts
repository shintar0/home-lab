import type { Request, Response } from "express";
import { dateFilterParamsSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { createSummaryRepository } from "../../repositories/golf/summary.repository.js";
import { getGolfSummary } from "../../services/golf/summary.service.js";

/**
 * [GET /api/golf/summary] ゴルフサマリー取得
 * クエリパラメータ:
 *   - start_date: 開始日（YYYY-MM-DD形式、オプション）
 *   - end_date: 終了日（YYYY-MM-DD形式、オプション）
 */
export const getSummary = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = dateFilterParamsSchema.safeParse(req.query);
	if (!params.success) {
		res.status(400).json({ error: "Invalid date parameters" });
		return;
	}

	const repo = createSummaryRepository(db);
	const summary = await getGolfSummary(
		params.data.start_date,
		params.data.end_date,
		repo,
	);
	res.json(summary);
};
