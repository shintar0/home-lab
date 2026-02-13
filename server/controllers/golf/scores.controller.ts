import type { Request, Response } from "express";
import { idParamSchema } from "../../../validations/common.js";
import { scoreContentSchema } from "../../../validations/golf.scores.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import * as scoresService from "../../services/golf/scores.service.js";

/**
 * GET /api/golf/scores - 全スコアを取得
 */
export const getAllScores = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const scores = await scoresService.getScores(db);
	res.json(scores);
};

/**
 * GET /api/golf/scores/:id - 指定IDのスコアを取得
 */
export const getScoreById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const score = await scoresService.getScoreById(params.data.id, db);
	res.json(score);
};

/**
 * POST /api/golf/scores - 新しいスコアを作成
 */
export const createScore = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = scoreContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid score data");
	}
	const createdScore = await scoresService.createScore(body.data, db);
	res.status(201).json(createdScore);
};

/**
 * PUT /api/golf/scores/:id - 指定IDのスコアを更新
 */
export const updateScore = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = scoreContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid score data");
	}
	const updatedScore = await scoresService.updateScore(
		params.data.id,
		body.data,
		db,
	);
	res.json(updatedScore);
};

/**
 * DELETE /api/golf/scores/:id - 指定IDのスコアを削除
 */
export const deleteScore = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await scoresService.deleteScore(params.data.id, db);
	res.status(204).send();
};
