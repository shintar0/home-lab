import type { Request, Response } from "express";
import {
	gameContentSchema,
	gameUpdateSchema,
} from "../../../validations/mahjong/games.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createGamesRepository } from "../../repositories/mahjong/games.repository.js";
import * as gamesService from "../../services/mahjong/games.service.js";

/**
 * POST /api/mahjong/games - ゲームを新規追加（スコアも一括登録）
 */
export const createGame = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = gameContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid game data");
	}
	const repo = createGamesRepository(db);
	const created = await gamesService.createGame(body.data, repo);
	res.status(201).json(created);
};

/**
 * PUT /api/mahjong/games/:id - 指定IDのゲームスコアを更新
 */
export const updateGame = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = gameUpdateSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid game data");
	}
	const repo = createGamesRepository(db);
	const updated = await gamesService.updateGame(
		params.data.id,
		body.data.scores,
		repo,
	);
	res.json(updated);
};

/**
 * DELETE /api/mahjong/games/:id - 指定IDのゲームを削除（スコアも削除）
 */
export const deleteGame = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createGamesRepository(db);
	await gamesService.deleteGame(params.data.id, repo);
	res.status(204).send();
};
