import type { Request, Response } from "express";
import { idParamSchema } from "../../../validations/common.js";
import { monthlyMemoContentSchema } from "../../../validations/money.monthly-memos.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import * as monthlyMemosService from "../../services/money/monthly-memos.service.js";

/**
 * GET /api/money/monthly-memos - 全月間メモを取得
 */
export const getAllMonthlyMemos = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const memos = await monthlyMemosService.getMonthlyMemos(db);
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
	const memo = await monthlyMemosService.getMonthlyMemoById(params.data.id, db);
	res.json(memo);
};

/**
 * POST /api/money/monthly-memos - 新しい月間メモを作成
 */
export const createMonthlyMemo = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = monthlyMemoContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid monthly memo data");
	}
	const createdMemo = await monthlyMemosService.createMonthlyMemo(
		body.data,
		db,
	);
	res.status(201).json(createdMemo);
};

/**
 * PUT /api/money/monthly-memos/:id - 指定IDの月間メモを更新
 */
export const updateMonthlyMemo = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = monthlyMemoContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid monthly memo data");
	}
	const updatedMemo = await monthlyMemosService.updateMonthlyMemo(
		params.data.id,
		body.data,
		db,
	);
	res.json(updatedMemo);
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
	await monthlyMemosService.deleteMonthlyMemo(params.data.id, db);
	res.status(204).send();
};
