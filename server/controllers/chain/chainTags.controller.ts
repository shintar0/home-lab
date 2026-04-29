import type { Request, Response } from "express";
import { chainTagBodySchema } from "../../../validations/chain/chainTags.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createChainTagsRepository } from "../../repositories/chain/chainTags.repository.js";
import * as chainTagsService from "../../services/chain/chainTags.service.js";

/**
 * GET /api/chain/tags - チェーン店タグ一覧を取得
 * @returns タグの配列
 */
export const getAllChainTags = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const repo = createChainTagsRepository(db);
	const result = await chainTagsService.getChainTags(repo);
	res.json(result);
};

/**
 * POST /api/chain/tags - チェーン店タグを新規作成
 * @throws {BadRequestError} 無効なリクエストボディの場合
 * @returns 作成されたタグ
 */
export const createChainTag = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = chainTagBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid chain tag data");
	}
	const repo = createChainTagsRepository(db);
	const tag = await chainTagsService.createChainTag(body.data.name, repo);
	res.status(201).json(tag);
};

/**
 * DELETE /api/chain/tags/:id - チェーン店タグを削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} タグが見つからない場合
 */
export const deleteChainTag = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createChainTagsRepository(db);
	await chainTagsService.deleteChainTag(params.data.id, repo);
	res.status(204).send();
};
