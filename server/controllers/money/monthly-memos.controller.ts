import type { Request, Response } from "express";
import { monthlyMemoContentSchema } from "../../../validations/money/monthly-memos.js";
import {
	idParamSchema,
	yearMonthFilterParamsSchema,
} from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createAssetsRepository } from "../../repositories/money/assets.repository.js";
import { createMonthlyMemosRepository } from "../../repositories/money/monthly-memos.repository.js";
import * as monthlyMemosService from "../../services/money/monthly-memos.service.js";

/**
 * GET /api/money/monthly-memos - 全月間メモを取得
 * クエリパラメータで年月フィルタを指定可能（例: ?start_year=2024&start_month=1&end_year=2024&end_month=12）
 */
export const getAllMonthlyMemos = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = yearMonthFilterParamsSchema.safeParse(req.query);
	if (!params.success) {
		throw new BadRequestError("Invalid query parameters");
	}
	const memos = await monthlyMemosService.getMonthlyMemos(
		params.data.start_year,
		params.data.start_month,
		params.data.end_year,
		params.data.end_month,
		createMonthlyMemosRepository(db),
	);
	res.json(memos);
};

/**
 * GET /api/money/monthly-memos/:id - 指定IDの月間メモを取得
 */
export const getMonthlyMemoById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const memo = await monthlyMemosService.getMonthlyMemoById(
		params.data.id,
		createMonthlyMemosRepository(db),
	);
	res.json(memo);
};

/**
 * PUT /api/money/monthly-memos - UPSERT（更新または作成）
 */
export const upsertMonthlyMemo = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = monthlyMemoContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid monthly memo data");
	}
	const memo = await monthlyMemosService.upsertMonthlyMemo(
		body.data,
		createMonthlyMemosRepository(db),
		createAssetsRepository(db),
	);
	res.json(memo);
};

/**
 * DELETE /api/money/monthly-memos/:id - 指定IDの月間メモを削除
 */
export const deleteMonthlyMemo = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await monthlyMemosService.deleteMonthlyMemo(
		params.data.id,
		createMonthlyMemosRepository(db),
		createAssetsRepository(db),
	);
	res.status(204).send();
};
