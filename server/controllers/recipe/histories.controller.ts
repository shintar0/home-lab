import type { Request, Response } from "express";
import { historyContentSchema } from "../../../validations/recipe/histories.js";
import {
	dateFilterParamsSchema,
	idParamSchema,
} from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createHistoriesRepository } from "../../repositories/recipe/histories.repository.js";
import * as historiesService from "../../services/recipe/histories.service.js";

/**
 * GET /api/recipe/histories - 全レシピ履歴を取得（期間絞り込み可能）
 * クエリパラメータで期間フィルタを指定可能（例: ?start_date=2024-01-01&end_date=2024-12-31）
 * @returns 全レシピ履歴の配列
 */
export const getAllRecipeHistories = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = dateFilterParamsSchema.safeParse(req.query);
	if (!params.success) {
		throw new BadRequestError("Invalid date filter parameters");
	}
	const repo = createHistoriesRepository(db);
	const histories = await historiesService.getRecipeHistories(
		{ startDate: params.data.start_date, endDate: params.data.end_date },
		repo,
	);
	res.json(histories);
};

/**
 * GET /api/recipe/histories/:id - 指定IDのレシピ履歴を取得
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} レシピ履歴が見つからない場合
 * @returns 指定IDのレシピ履歴
 */
export const getRecipeHistoryById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createHistoriesRepository(db);
	const history = await historiesService.getRecipeHistoryById(
		params.data.id,
		repo,
	);
	res.json(history);
};

/**
 * POST /api/recipe/histories - 新しいレシピ履歴を作成
 * @throws {BadRequestError} 無効な履歴データの場合
 * @returns 作成されたレシピ履歴
 */
export const createRecipeHistory = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = historyContentSchema.safeParse(req.body);

	if (!body.success) {
		throw new BadRequestError("Invalid history data");
	}

	const repo = createHistoriesRepository(db);
	const createdHistory = await historiesService.createRecipeHistory(
		body.data,
		repo,
	);
	res.status(201).json(createdHistory);
};

/**
 * PUT /api/recipe/histories/:id - 指定IDのレシピ履歴を更新
 * @throws {BadRequestError} 無効なIDパラメータまたは履歴データの場合
 * @throws {NotFoundError} レシピ履歴が見つからない場合
 * @returns 更新されたレシピ履歴
 */
export const updateRecipeHistory = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}

	const body = historyContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid history data");
	}

	const repo = createHistoriesRepository(db);
	const updatedHistory = await historiesService.updateRecipeHistory(
		params.data.id,
		body.data,
		repo,
	);
	res.json(updatedHistory);
};

/**
 * DELETE /api/recipe/histories/:id - 指定IDのレシピ履歴を削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} レシピ履歴が見つからない場合
 */
export const deleteRecipeHistory = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}

	const repo = createHistoriesRepository(db);
	await historiesService.deleteRecipeHistory(params.data.id, repo);
	res.status(204).send();
};
