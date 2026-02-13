import type { Request, Response } from "express";
import { idParamSchema } from "../../validations/common.js";
import { storeContentSchema } from "../../validations/recipe.stores.js";
import { db } from "../db.js";
import { BadRequestError } from "../errors/BadRequestError.js";
import * as recipeStoresService from "../services/recipe.stores.service.js";

/**
 * GET /api/recipe/stores - 全店舗を取得
 * @returns 全店舗の配列
 */
export const getAllRecipeStores = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const stores = await recipeStoresService.getRecipeStores(db);
	res.json(stores);
};

/**
 * GET /api/recipe/stores/:id - 指定IDの店舗を取得
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} 店舗が見つからない場合
 * @returns 指定IDの店舗
 */
export const getRecipeStoreById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const store = await recipeStoresService.getRecipeStoreById(
		params.data.id,
		db,
	);
	res.json(store);
};

/**
 * POST /api/recipe/stores - 新しい店舗を作成
 * @throws {BadRequestError} 無効な店舗データの場合
 * @returns 作成された店舗
 */
export const createRecipeStore = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = storeContentSchema.safeParse(req.body);

	if (!body.success) {
		throw new BadRequestError("Invalid store data");
	}

	const createdStore = await recipeStoresService.createRecipeStore(
		body.data,
		db,
	);
	res.status(201).json(createdStore);
};

/**
 * PUT /api/recipe/stores/:id - 指定IDの店舗を更新
 * @throws {BadRequestError} 無効なIDパラメータまたは店舗データの場合
 * @throws {NotFoundError} 店舗が見つからない場合
 * @returns 更新された店舗
 */
export const updateRecipeStore = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}

	const body = storeContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid store data");
	}

	const updatedStore = await recipeStoresService.updateRecipeStore(
		params.data.id,
		body.data,
		db,
	);
	res.json(updatedStore);
};

/**
 * DELETE /api/recipe/stores/:id - 指定IDの店舗を削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} 店舗が見つからない場合
 */
export const deleteRecipeStore = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}

	await recipeStoresService.deleteRecipeStore(params.data.id, db);
	res.status(204).send();
};
