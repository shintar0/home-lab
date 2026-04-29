import type { Request, Response } from "express";
import { standardGrowthDataQuerySchema } from "../../../validations/growth/standard-growth-data.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createStandardGrowthDataRepository } from "../../repositories/growth/standard-growth-data.repository.js";
import * as standardGrowthDataService from "../../services/growth/standard-growth-data.service.js";

/**
 * [GET /api/growth/standard-growth-data] 標準発育値の一覧を取得
 * クエリパラメータ:
 *   - sex: 性別（'male' | 'female'、省略時は両性別を返す）
 */
export const getStandardGrowthDataController = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const query = standardGrowthDataQuerySchema.safeParse(req.query);
	if (!query.success) {
		throw new BadRequestError("Invalid query parameter");
	}
	const result = await standardGrowthDataService.getStandardGrowthData(
		query.data.sex,
		createStandardGrowthDataRepository(db),
	);
	res.status(200).json(result);
};
