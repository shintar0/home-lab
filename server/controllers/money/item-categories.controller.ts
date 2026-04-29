import type { Request, Response } from "express";
import {
	itemCategoryContentSchema,
	itemCategoryQueryParamsSchema,
} from "../../../validations/money/item-categories.js";
import {
	idOptionalParamSchema,
	idParamSchema,
} from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createItemCategoriesRepository } from "../../repositories/money/item-categories.repository.js";
import * as itemCategoriesService from "../../services/money/item-categories.service.js";

/**
 * GET /api/money/item-categories - 品目カテゴリの一覧を取得
 * クエリパラメータで絞り込み可能（例: ?search=食費&category_id=3）
 * @param req
 * @param res
 */
export const getItemCategories = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = itemCategoryQueryParamsSchema.safeParse(req.query);
	if (!params.success) {
		throw new BadRequestError("Invalid item category filters");
	}
	const repo = createItemCategoriesRepository(db);
	const result = await itemCategoriesService.getItemCategories(
		params.data,
		repo,
	);
	res.json(result);
};

/**
 * GET /api/money/item-categories/:id - 指定IDの品目カテゴリを取得
 * @param req
 * @param res
 */
export const getItemCategoryById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createItemCategoriesRepository(db);
	const item = await itemCategoriesService.getItemCategoryById(
		params.data.id,
		repo,
	);
	res.json(item);
};

/**
 * PUT /api/money/item-categories - 品目カテゴリの作成または更新
 * @param req
 * @param res
 */
export const upsertItemCategory = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idOptionalParamSchema.safeParse(req.query);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = itemCategoryContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid item category data");
	}
	const repo = createItemCategoriesRepository(db);
	const itemCategory = await itemCategoriesService.upsertItemCategory(
		params.data.id,
		body.data,
		repo,
	);
	res.json(itemCategory);
};

/**
 * DELETE /api/money/item-categories/:id - 指定IDの品目カテゴリを削除
 * @param req
 * @param res
 */
export const deleteItemCategory = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createItemCategoriesRepository(db);
	await itemCategoriesService.deleteItemCategory(params.data.id, repo);
	res.status(204).send();
};
