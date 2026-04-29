import type { Request, Response } from "express";
import {
	assetContentSchema,
	lockContentSchema,
} from "../../../validations/money/assets.js";
import {
	idParamSchema,
	yearMonthFilterParamsSchema,
} from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createAssetsRepository } from "../../repositories/money/assets.repository.js";
import * as assetsService from "../../services/money/assets.service.js";

/**
 * GET /api/money/assets - 全資産を取得
 * クエリパラメータで年月フィルタを指定可能（例: ?start_year=2024&start_month=1&end_year=2024&end_month=12）
 */
export const getAllAssets = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = yearMonthFilterParamsSchema.safeParse(req.query);
	if (!params.success) {
		throw new BadRequestError("Invalid query parameters");
	}
	const repo = createAssetsRepository(db);
	const assets = await assetsService.getAssets(
		params.data.start_year,
		params.data.start_month,
		params.data.end_year,
		params.data.end_month,
		repo,
	);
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
	const repo = createAssetsRepository(db);
	const asset = await assetsService.getAssetById(params.data.id, repo);
	res.json(asset);
};

/**
 * PUT /api/money/assets - UPSERT（更新または作成）
 */
export const upsertAsset = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = assetContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid asset data");
	}
	const repo = createAssetsRepository(db);
	const asset = await assetsService.upsertAsset(body.data, repo);
	res.json(asset);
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
	const repo = createAssetsRepository(db);
	await assetsService.deleteAsset(params.data.id, repo);
	res.status(204).send();
};

/**
 * PUT /api/money/lock - 指定年月のロック状態を切り替える
 */
export const lockMonth = async (req: Request, res: Response): Promise<void> => {
	const body = lockContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid lock data");
	}
	const repo = createAssetsRepository(db);
	const asset = await assetsService.lockMonth(
		body.data.year,
		body.data.month,
		body.data.locked,
		repo,
	);
	res.json(asset);
};
