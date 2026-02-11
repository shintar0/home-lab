import type { Request, Response } from "express";
import * as recipeMenusService from "../services/recipe.menus.service.js";
import { BadRequestError } from "../errors/BadRequestError.js";
import { menuContentSchema } from "../../validations/recipe.menus.js";
import { idParamSchema } from "../../validations/common.js";
import { db } from "../db.js";

/**
 * GET /api/recipe/menus - 全レシピメニューを取得
 * @returns 全レシピメニューの配列
 */
export const getAllRecipeMenus = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const menus = await recipeMenusService.getRecipeMenus(db);
	res.json(menus);
};

/**
 * GET /api/recipe/menus/:id - 指定IDのレシピメニューを取得
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} レシピメニューが見つからない場合
 * @returns 指定IDのレシピメニュー
 */
export const getRecipeMenuById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const menu = await recipeMenusService.getRecipeMenuById(params.data.id, db);
	res.json(menu);
};

/**
 * POST /api/recipe/menus - 新しいレシピメニューを作成
 * @throws {BadRequestError} 無効なメニューデータの場合
 * @returns 作成されたレシピメニュー
 */
export const createRecipeMenu = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = menuContentSchema.safeParse(req.body);

	if (!body.success) {
		throw new BadRequestError("Invalid menu data");
	}

	const createdMenu = await recipeMenusService.createRecipeMenu(body.data, db);
	res.status(201).json(createdMenu);
};

/**
 * PUT /api/recipe/menus/:id - 指定IDのレシピメニューを更新
 * @throws {BadRequestError} 無効なIDパラメータまたはメニューデータの場合
 * @throws {NotFoundError} レシピメニューが見つからない場合
 * @returns 更新されたレシピメニュー
 */
export const updateRecipeMenu = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}

	const body = menuContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid menu data");
	}

	const updatedMenu = await recipeMenusService.updateRecipeMenu(
		params.data.id,
		body.data,
		db,
	);
	res.json(updatedMenu);
};

/**
 * DELETE /api/recipe/menus/:id - 指定IDのレシピメニューを削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} レシピメニューが見つからない場合
 */
export const deleteRecipeMenu = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}

	await recipeMenusService.deleteRecipeMenu(params.data.id, db);
	res.status(204).send();
};
