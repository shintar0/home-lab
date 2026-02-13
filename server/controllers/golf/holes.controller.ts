import type { Request, Response } from "express";
import { idParamSchema } from "../../../validations/common.js";
import { holeContentSchema } from "../../../validations/golf.holes.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import * as holesService from "../../services/golf/holes.service.js";

/**
 * GET /api/golf/holes - 全ホールを取得
 */
export const getAllHoles = async (_: Request, res: Response): Promise<void> => {
	const holes = await holesService.getHoles(db);
	res.json(holes);
};

/**
 * GET /api/golf/holes/:id - 指定IDのホールを取得
 */
export const getHoleById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const hole = await holesService.getHoleById(params.data.id, db);
	res.json(hole);
};

/**
 * POST /api/golf/holes - 新しいホールを作成
 */
export const createHole = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = holeContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid hole data");
	}
	const createdHole = await holesService.createHole(body.data, db);
	res.status(201).json(createdHole);
};

/**
 * PUT /api/golf/holes/:id - 指定IDのホールを更新
 */
export const updateHole = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = holeContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid hole data");
	}
	const updatedHole = await holesService.updateHole(
		params.data.id,
		body.data,
		db,
	);
	res.json(updatedHole);
};

/**
 * DELETE /api/golf/holes/:id - 指定IDのホールを削除
 */
export const deleteHole = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await holesService.deleteHole(params.data.id, db);
	res.status(204).send();
};
