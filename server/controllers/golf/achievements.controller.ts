import type { Request, Response } from "express";
import { db } from "../../db.js";
import { createAchievementsRepository } from "../../repositories/golf/achievements.repository.js";
import { getAchievements } from "../../services/golf/achievements.service.js";

export const getGolfAchievements = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const repo = createAchievementsRepository(db);
	const achievements = await getAchievements(repo);
	res.json(achievements);
};
