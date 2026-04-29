import type { Request, Response } from "express";
import { matchContentSchema } from "../../../validations/mahjong/matches.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createGamesRepository } from "../../repositories/mahjong/games.repository.js";
import { createMatchesRepository } from "../../repositories/mahjong/matches.repository.js";
import * as matchesService from "../../services/mahjong/matches.service.js";

/**
 * GET /api/mahjong/matches - 全対局を取得（参加プレーヤー・ゲーム数付き）
 */
export const getAllMatches = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const result = await matchesService.getMatches(createMatchesRepository(db));
	res.json(result);
};

/**
 * GET /api/mahjong/matches/:id - 指定IDの対局詳細を取得
 */
export const getMatchById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const match = await matchesService.getMatchById(
		params.data.id,
		createMatchesRepository(db),
		createGamesRepository(db),
	);
	res.json(match);
};

/**
 * POST /api/mahjong/matches - 新しい対局を作成
 */
export const createMatch = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = matchContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid match data");
	}
	const created = await matchesService.createMatch(
		body.data,
		createMatchesRepository(db),
	);
	res.status(201).json(created);
};

/**
 * PUT /api/mahjong/matches/:id - 指定IDの対局を更新
 */
export const updateMatch = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = matchContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid match data");
	}
	const updated = await matchesService.updateMatch(
		params.data.id,
		body.data,
		createMatchesRepository(db),
	);
	res.json(updated);
};

/**
 * DELETE /api/mahjong/matches/:id - 指定IDの対局を削除（関連データも削除）
 */
export const deleteMatch = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await matchesService.deleteMatch(params.data.id, createMatchesRepository(db));
	res.status(204).send();
};
