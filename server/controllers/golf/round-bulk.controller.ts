import type { Request, Response } from "express";
import {
	roundBulkCreateSchema,
	roundBulkUpdateSchema,
} from "../../../validations/golf/round-bulk.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createRoundBulkRepository } from "../../repositories/golf/roundBulk.repository.js";
import {
	createRoundBulk,
	deleteRoundBulk,
	updateRoundBulk,
} from "../../services/golf/round-bulk.service.js";

/**
 * [POST /api/golf/rounds/bulk] ラウンド一括登録
 */
export const createRound = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const parsed = roundBulkCreateSchema.safeParse(req.body);
	if (!parsed.success) {
		throw new BadRequestError(parsed.error.message);
	}

	const repo = createRoundBulkRepository(db);
	const result = await createRoundBulk(parsed.data, repo);
	res.status(201).json(result);
};

/**
 * [PUT /api/golf/rounds/bulk/:id] ラウンド一括更新
 */
export const updateRound = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}

	const parsed = roundBulkUpdateSchema.safeParse(req.body);
	if (!parsed.success) {
		throw new BadRequestError(parsed.error.message);
	}

	const repo = createRoundBulkRepository(db);
	const result = await updateRoundBulk(params.data.id, parsed.data, repo);
	res.status(200).json(result);
};

/**
 * [DELETE /api/golf/rounds/bulk/:id] ラウンド一括削除
 */
export const deleteRound = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}

	const repo = createRoundBulkRepository(db);
	await deleteRoundBulk(params.data.id, repo);
	res.status(204).send();
};
