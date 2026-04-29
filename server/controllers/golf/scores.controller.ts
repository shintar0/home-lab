import type { Request, Response } from "express";
import { scoreContentSchema } from "../../../validations/golf/scores.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createScoresRepository } from "../../repositories/golf/scores.repository.js";
import * as scoresService from "../../services/golf/scores.service.js";

/**
 * GET /api/golf/scores - 全スコアを取得
 */
export const getAllScores = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const repo = createScoresRepository(db);
	const scores = await scoresService.getScores(repo);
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
	const repo = createScoresRepository(db);
	const score = await scoresService.getScoreById(params.data.id, repo);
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
	const repo = createScoresRepository(db);
	const createdScore = await scoresService.createScore(body.data, repo);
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
	const repo = createScoresRepository(db);
	const updatedScore = await scoresService.updateScore(
		params.data.id,
		body.data,
		repo,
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
	const repo = createScoresRepository(db);
	await scoresService.deleteScore(params.data.id, repo);
	res.status(204).send();
};
