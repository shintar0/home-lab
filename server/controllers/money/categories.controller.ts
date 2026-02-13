import type { Request, Response } from "express";
import { idParamSchema } from "../../../validations/common.js";
import { categoryContentSchema } from "../../../validations/money.categories.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import * as categoriesService from "../../services/money/categories.service.js";

/**
 * GET /api/money/categories - 全カテゴリを取得
 */
export const getAllCategories = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const categories = await categoriesService.getCategories(db);
	res.json(categories);
};

/**
 * GET /api/money/categories/:id - 指定IDのカテゴリを取得
 */
export const getCategoryById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const category = await categoriesService.getCategoryById(params.data.id, db);
	res.json(category);
};

/**
 * POST /api/money/categories - 新しいカテゴリを作成
 */
export const createCategory = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = categoryContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid category data");
	}
	const createdCategory = await categoriesService.createCategory(body.data, db);
	res.status(201).json(createdCategory);
};

/**
 * PUT /api/money/categories/:id - 指定IDのカテゴリを更新
 */
export const updateCategory = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = categoryContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid category data");
	}
	const updatedCategory = await categoriesService.updateCategory(
		params.data.id,
		body.data,
		db,
	);
	res.json(updatedCategory);
};

/**
 * DELETE /api/money/categories/:id - 指定IDのカテゴリを削除
 */
export const deleteCategory = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await categoriesService.deleteCategory(params.data.id, db);
	res.status(204).send();
};
