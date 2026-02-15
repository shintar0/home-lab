import type { Request, Response } from "express";
import { db } from "../../db.js";
import { getRandomRecommendation } from "../../services/recipe/recommendation.service.js";

/**
 * [GET /api/recipe/recommendation] ランダムおすすめメニュー取得
 */
export const getRecommendation = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const recommendation = await getRandomRecommendation(db);
	res.json(recommendation);
};
