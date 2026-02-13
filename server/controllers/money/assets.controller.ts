import type { Request, Response } from "express";
import { idParamSchema } from "../../../validations/common.js";
import { assetContentSchema } from "../../../validations/money.assets.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import * as assetsService from "../../services/money/assets.service.js";

/**
 * GET /api/money/assets - 全資産を取得
 */
export const getAllAssets = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const assets = await assetsService.getAssets(db);
	res.json(assets);
};

/**
 * GET /api/money/assets/:id - 指定IDの資産を取得
 */
export const getAssetById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const asset = await assetsService.getAssetById(params.data.id, db);
	res.json(asset);
};

/**
 * POST /api/money/assets - 新しい資産を作成
 */
export const createAsset = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = assetContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid asset data");
	}
	const createdAsset = await assetsService.createAsset(body.data, db);
	res.status(201).json(createdAsset);
};

/**
 * PUT /api/money/assets/:id - 指定IDの資産を更新
 */
export const updateAsset = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = assetContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid asset data");
	}
	const updatedAsset = await assetsService.updateAsset(
		params.data.id,
		body.data,
		db,
	);
	res.json(updatedAsset);
};

/**
 * DELETE /api/money/assets/:id - 指定IDの資産を削除
 */
export const deleteAsset = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await assetsService.deleteAsset(params.data.id, db);
	res.status(204).send();
};
