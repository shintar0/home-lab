import type { Request, Response } from "express";
import { chainStoreBodySchema } from "../../../validations/chain/chainStores.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createChainStoresRepository } from "../../repositories/chain/chainStores.repository.js";
import * as chainStoresService from "../../services/chain/chainStores.service.js";

/**
 * GET /api/chain/stores - チェーン店一覧を取得
 * @returns タグ付きチェーン店の配列
 */
export const getAllChainStores = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const repo = createChainStoresRepository(db);
	const result = await chainStoresService.getChainStores(repo);
	res.json(result);
};

/**
 * GET /api/chain/stores/:id - 指定IDのチェーン店を取得
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} チェーン店が見つからない場合
 * @returns タグ付きチェーン店
 */
export const getChainStoreById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createChainStoresRepository(db);
	const chainStore = await chainStoresService.getChainStoreById(
		params.data.id,
		repo,
	);
	res.json(chainStore);
};

/**
 * POST /api/chain/stores - チェーン店を新規作成
 * @throws {BadRequestError} 無効なリクエストボディの場合
 * @returns 作成されたタグ付きチェーン店
 */
export const createChainStore = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = chainStoreBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid chain store data");
	}
	const repo = createChainStoresRepository(db);
	const chainStore = await chainStoresService.createChainStore(body.data, repo);
	res.status(201).json(chainStore);
};

/**
 * PUT /api/chain/stores/:id - チェーン店を更新
 * @throws {BadRequestError} 無効なIDパラメータまたはリクエストボディの場合
 * @throws {NotFoundError} チェーン店が見つからない場合
 * @returns 更新されたタグ付きチェーン店
 */
export const updateChainStore = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = chainStoreBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid chain store data");
	}
	const repo = createChainStoresRepository(db);
	const chainStore = await chainStoresService.updateChainStore(
		params.data.id,
		body.data,
		repo,
	);
	res.json(chainStore);
};

/**
 * DELETE /api/chain/stores/:id - チェーン店を削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} チェーン店が見つからない場合
 */
export const deleteChainStore = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createChainStoresRepository(db);
	await chainStoresService.deleteChainStore(params.data.id, repo);
	res.status(204).send();
};
