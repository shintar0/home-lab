import type { Request, Response } from "express";
import { categoryGroupContentSchema } from "../../../validations/money/category-groups.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createCategoryGroupsRepository } from "../../repositories/money/category-groups.repository.js";
import * as categoryGroupsService from "../../services/money/category-groups.service.js";

/**
 * GET /api/money/category-groups - 全カテゴリグループを取得
 */
export const getAllCategoryGroups = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const repo = createCategoryGroupsRepository(db);
	const groups = await categoryGroupsService.getCategoryGroups(repo);
	res.json(groups);
};

/**
 * GET /api/money/category-groups/:id - 指定IDのカテゴリグループを取得
 */
export const getCategoryGroupById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createCategoryGroupsRepository(db);
	const group = await categoryGroupsService.getCategoryGroupById(
		params.data.id,
		repo,
	);
	res.json(group);
};

/**
 * POST /api/money/category-groups - 新しいカテゴリグループを作成
 */
export const createCategoryGroup = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = categoryGroupContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid category group data");
	}
	const repo = createCategoryGroupsRepository(db);
	const createdGroup = await categoryGroupsService.createCategoryGroup(
		body.data,
		repo,
	);
	res.status(201).json(createdGroup);
};

/**
 * PUT /api/money/category-groups/:id - 指定IDのカテゴリグループを更新
 */
export const updateCategoryGroup = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = categoryGroupContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid category group data");
	}
	const repo = createCategoryGroupsRepository(db);
	const updatedGroup = await categoryGroupsService.updateCategoryGroup(
		params.data.id,
		body.data,
		repo,
	);
	res.json(updatedGroup);
};

/**
 * DELETE /api/money/category-groups/:id - 指定IDのカテゴリグループを削除
 */
export const deleteCategoryGroup = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createCategoryGroupsRepository(db);
	await categoryGroupsService.deleteCategoryGroup(params.data.id, repo);
	res.status(204).send();
};
