import type { Request, Response } from "express";
import { menuContentSchema } from "../../../validations/recipe/menus.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createMenusRepository } from "../../repositories/recipe/menus.repository.js";
import * as menusService from "../../services/recipe/menus.service.js";

/**
 * GET /api/recipe/menus - 全レシピメニューを取得
 * @returns 全レシピメニューの配列
 */
export const getAllRecipeMenus = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const repo = createMenusRepository(db);
	const menus = await menusService.getRecipeMenus(repo);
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
	const repo = createMenusRepository(db);
	const menu = await menusService.getRecipeMenuById(params.data.id, repo);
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

	const repo = createMenusRepository(db);
	const createdMenu = await menusService.createRecipeMenu(body.data, repo);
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

	const repo = createMenusRepository(db);
	const updatedMenu = await menusService.updateRecipeMenu(
		params.data.id,
		body.data,
		repo,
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

	const repo = createMenusRepository(db);
	await menusService.deleteRecipeMenu(params.data.id, repo);
	res.status(204).send();
};
