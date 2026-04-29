import type { Request, Response } from "express";
import { db } from "../../db.js";
import { createHomeCountsRepository } from "../../repositories/home/home-counts.repository.js";
import * as homeCountsService from "../../services/home/home-counts.service.js";

/**
 * GET /api/home/counts - Home画面用の各機能の登録件数を取得
 * MANGA,MOVIE,BOOKMARKはsecret/top-secretを除く件数を返す
 */
export const getHomeCounts = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const repo = createHomeCountsRepository(db);
	const counts = await homeCountsService.getHomeCounts(repo);
	res.json(counts);
};
