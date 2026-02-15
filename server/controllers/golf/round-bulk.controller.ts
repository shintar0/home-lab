import type { Request, Response } from "express";
import { roundBulkCreateSchema } from "../../../validations/golf/round-bulk.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createRoundBulk } from "../../services/golf/round-bulk.service.js";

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

	const result = await createRoundBulk(parsed.data, db);
	res.status(201).json(result);
};
