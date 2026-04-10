import type { Request, Response } from "express";
import { chainTagBodySchema } from "../../../validations/chain/chainTags.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import * as chainTagsService from "../../services/chain/chainTags.service.js";

/**
 * GET /api/chain/tags - チェーン店タグ一覧を取得
 * @returns タグの配列
 */
export const getAllChainTags = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const result = await chainTagsService.getChainTags(db);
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
	const tag = await chainTagsService.createChainTag(body.data.name, db);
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
	await chainTagsService.deleteChainTag(params.data.id, db);
	res.status(204).send();
};
