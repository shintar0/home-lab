import type { Request, Response } from "express";
import { idParamSchema } from "../../../validations/common.js";
import { categoryGroupContentSchema } from "../../../validations/money.category-groups.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import * as categoryGroupsService from "../../services/money/category-groups.service.js";

/**
 * GET /api/money/category-groups - 全カテゴリグループを取得
 */
export const getAllCategoryGroups = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const groups = await categoryGroupsService.getCategoryGroups(db);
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
	const group = await categoryGroupsService.getCategoryGroupById(
		params.data.id,
		db,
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
	const createdGroup = await categoryGroupsService.createCategoryGroup(
		body.data,
		db,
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
	const updatedGroup = await categoryGroupsService.updateCategoryGroup(
		params.data.id,
		body.data,
		db,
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
	await categoryGroupsService.deleteCategoryGroup(params.data.id, db);
	res.status(204).send();
};
