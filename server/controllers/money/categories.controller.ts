import type { Request, Response } from "express";
import { categoryContentSchema } from "../../../validations/money/categories.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createCategoriesRepository } from "../../repositories/money/categories.repository.js";
import * as categoriesService from "../../services/money/categories.service.js";

/**
 * GET /api/money/categories - 全カテゴリを取得
 */
export const getAllCategories = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const repo = createCategoriesRepository(db);
	const categories = await categoriesService.getCategories(repo);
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
	const repo = createCategoriesRepository(db);
	const category = await categoriesService.getCategoryById(
		params.data.id,
		repo,
	);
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
	const repo = createCategoriesRepository(db);
	const createdCategory = await categoriesService.createCategory(
		body.data,
		repo,
	);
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
	const repo = createCategoriesRepository(db);
	const updatedCategory = await categoriesService.updateCategory(
		params.data.id,
		body.data,
		repo,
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
	const repo = createCategoriesRepository(db);
	await categoriesService.deleteCategory(params.data.id, repo);
	res.status(204).send();
};
