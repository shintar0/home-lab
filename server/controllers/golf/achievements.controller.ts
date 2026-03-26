import type { Request, Response } from "express";
import { db } from "../../db.js";
import { getAchievements } from "../../services/golf/achievements.service.js";

export const getGolfAchievements = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const achievements = await getAchievements(db);
	res.json(achievements);
};
