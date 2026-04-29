import type { Request, Response } from "express";
import { playerContentSchema } from "../../../validations/mahjong/players.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createPlayersRepository } from "../../repositories/mahjong/players.repository.js";
import * as playersService from "../../services/mahjong/players.service.js";

/**
 * GET /api/mahjong/players - 全プレーヤーを取得
 */
export const getAllPlayers = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const repo = createPlayersRepository(db);
	const result = await playersService.getPlayers(repo);
	res.json(result);
};

/**
 * GET /api/mahjong/players/:id - 指定IDのプレーヤーを取得
 */
export const getPlayerById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createPlayersRepository(db);
	const player = await playersService.getPlayerById(params.data.id, repo);
	res.json(player);
};

/**
 * POST /api/mahjong/players - 新しいプレーヤーを作成
 */
export const createPlayer = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = playerContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid player data");
	}
	const repo = createPlayersRepository(db);
	const created = await playersService.createPlayer(body.data, repo);
	res.status(201).json(created);
};

/**
 * PUT /api/mahjong/players/:id - 指定IDのプレーヤーを更新
 */
export const updatePlayer = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = playerContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid player data");
	}
	const repo = createPlayersRepository(db);
	const updated = await playersService.updatePlayer(
		params.data.id,
		body.data,
		repo,
	);
	res.json(updated);
};

/**
 * DELETE /api/mahjong/players/:id - 指定IDのプレーヤーを削除
 */
export const deletePlayer = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createPlayersRepository(db);
	await playersService.deletePlayer(params.data.id, repo);
	res.status(204).send();
};
