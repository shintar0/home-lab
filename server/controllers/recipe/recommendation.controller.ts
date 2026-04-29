import type { Request, Response } from "express";
import { db } from "../../db.js";
import { createRecommendationRepository } from "../../repositories/recipe/recommendation.repository.js";
import { getRandomRecommendation } from "../../services/recipe/recommendation.service.js";

/**
 * [GET /api/recipe/recommendation] ランダムおすすめメニュー取得
 */
export const getRecommendation = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const repo = createRecommendationRepository(db);
	const recommendation = await getRandomRecommendation(repo);
	res.json(recommendation);
};
