import type { Request, Response } from "express";
import {
	companionAttachBodySchema,
	companionBodySchema,
	companionIdParamSchema,
	idAndCompanionIdParamSchema,
} from "../../../validations/golf/companion.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createCompanionRepository } from "../../repositories/golf/companion.repository.js";
import * as companionService from "../../services/golf/companion.service.js";

/**
 * GET /api/golf/companions - 全同伴者を取得
 */
export const getAllCompanions = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const repo = createCompanionRepository(db);
	const result = await companionService.getCompanions(repo);
	res.json(result);
};

/**
 * POST /api/golf/companions - 同伴者を作成
 */
export const createCompanion = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = companionBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid companion data");
	}
	const repo = createCompanionRepository(db);
	const result = await companionService.createCompanion(body.data, repo);
	res.status(201).json(result);
};

/**
 * PUT /api/golf/companions/:companionId - 同伴者を更新
 */
export const updateCompanion = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = companionIdParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = companionBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid companion data");
	}
	const repo = createCompanionRepository(db);
	const result = await companionService.updateCompanion(
		params.data.companionId,
		body.data,
		repo,
	);
	res.json(result);
};

/**
 * DELETE /api/golf/companions/:companionId - 同伴者を削除
 */
export const deleteCompanion = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = companionIdParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createCompanionRepository(db);
	await companionService.deleteCompanion(params.data.companionId, repo);
	res.status(204).send();
};

/**
 * GET /api/golf/rounds/:id/companions - ラウンドの同伴者一覧を取得
 */
export const getCompanionsByRoundId = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createCompanionRepository(db);
	const result = await companionService.getCompanionsByRoundId(
		params.data.id,
		repo,
	);
	res.json(result);
};

/**
 * POST /api/golf/rounds/:id/companions - ラウンドに同伴者を紐付け
 */
export const attachCompanionToRound = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = companionAttachBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid companion data");
	}
	const repo = createCompanionRepository(db);
	await companionService.attachCompanionToRound(
		params.data.id,
		body.data.companion_id,
		repo,
	);
	res.status(204).send();
};

/**
 * DELETE /api/golf/rounds/:id/companions/:companionId - ラウンドから同伴者を外す
 */
export const detachCompanionFromRound = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idAndCompanionIdParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createCompanionRepository(db);
	await companionService.detachCompanionFromRound(
		params.data.id,
		params.data.companionId,
		repo,
	);
	res.status(204).send();
};
