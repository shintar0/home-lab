import type { Request, Response } from "express";
import {
	spotBodySchema,
	spotQuerySchema,
} from "../../../validations/spot/spots.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createSpotsRepository } from "../../repositories/spot/spots.repository.js";
import * as spotsService from "../../services/spot/spots.service.js";

/**
 * GET /api/spots - スポット一覧を取得
 */
export const getAllSpots = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const query = spotQuerySchema.safeParse(req.query);
	if (!query.success) {
		throw new BadRequestError("Invalid query parameters");
	}
	const repo = createSpotsRepository(db);
	const result = await spotsService.getSpots(query.data, repo);
	res.json(result);
};

/**
 * GET /api/spots/:id - 指定IDのスポットを取得
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} スポットが見つからない場合
 */
export const getSpotById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createSpotsRepository(db);
	const spot = await spotsService.getSpotById(params.data.id, repo);
	res.json(spot);
};

/**
 * POST /api/spots - スポットを新規作成
 * @throws {BadRequestError} 無効なリクエストボディの場合
 */
export const createSpot = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = spotBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid spot data");
	}
	const repo = createSpotsRepository(db);
	const spot = await spotsService.createSpot(body.data, repo);
	res.status(201).json(spot);
};

/**
 * PUT /api/spots/:id - スポットを更新
 * @throws {BadRequestError} 無効なIDパラメータまたはリクエストボディの場合
 * @throws {NotFoundError} スポットが見つからない場合
 */
export const updateSpot = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = spotBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid spot data");
	}
	const repo = createSpotsRepository(db);
	const spot = await spotsService.updateSpot(params.data.id, body.data, repo);
	res.json(spot);
};

/**
 * DELETE /api/spots/:id - スポットを削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} スポットが見つからない場合
 */
export const deleteSpot = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createSpotsRepository(db);
	await spotsService.deleteSpot(params.data.id, repo);
	res.status(204).send();
};
