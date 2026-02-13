import type { Request, Response } from "express";
import { idParamSchema } from "../../../validations/common.js";
import { roundContentSchema } from "../../../validations/golf.rounds.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import * as roundsService from "../../services/golf/rounds.service.js";

/**
 * GET /api/golf/rounds - 全ラウンドを取得
 */
export const getAllRounds = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const rounds = await roundsService.getRounds(db);
	res.json(rounds);
};

/**
 * GET /api/golf/rounds/:id - 指定IDのラウンドを取得
 */
export const getRoundById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const round = await roundsService.getRoundById(params.data.id, db);
	res.json(round);
};

/**
 * POST /api/golf/rounds - 新しいラウンドを作成
 */
export const createRound = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = roundContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid round data");
	}
	const createdRound = await roundsService.createRound(body.data, db);
	res.status(201).json(createdRound);
};

/**
 * PUT /api/golf/rounds/:id - 指定IDのラウンドを更新
 */
export const updateRound = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = roundContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid round data");
	}
	const updatedRound = await roundsService.updateRound(
		params.data.id,
		body.data,
		db,
	);
	res.json(updatedRound);
};

/**
 * DELETE /api/golf/rounds/:id - 指定IDのラウンドを削除
 */
export const deleteRound = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await roundsService.deleteRound(params.data.id, db);
	res.status(204).send();
};
