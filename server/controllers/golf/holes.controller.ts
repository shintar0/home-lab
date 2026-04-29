import type { Request, Response } from "express";
import { holeContentSchema } from "../../../validations/golf/holes.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createHolesRepository } from "../../repositories/golf/holes.repository.js";
import * as holesService from "../../services/golf/holes.service.js";

/**
 * GET /api/golf/holes - 全ホールを取得
 */
export const getAllHoles = async (_: Request, res: Response): Promise<void> => {
	const repo = createHolesRepository(db);
	const holes = await holesService.getHoles(repo);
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
	const repo = createHolesRepository(db);
	const hole = await holesService.getHoleById(params.data.id, repo);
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
	const repo = createHolesRepository(db);
	const createdHole = await holesService.createHole(body.data, repo);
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
	const repo = createHolesRepository(db);
	const updatedHole = await holesService.updateHole(
		params.data.id,
		body.data,
		repo,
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
	const repo = createHolesRepository(db);
	await holesService.deleteHole(params.data.id, repo);
	res.status(204).send();
};
