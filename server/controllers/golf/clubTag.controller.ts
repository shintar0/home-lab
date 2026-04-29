import type { Request, Response } from "express";
import {
	clubTagAttachBodySchema,
	clubTagCreateBodySchema,
	idAndTagIdParamSchema,
	tagIdParamSchema,
} from "../../../validations/golf/clubTag.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createClubTagRepository } from "../../repositories/golf/clubTag.repository.js";
import * as clubTagService from "../../services/golf/clubTag.service.js";

/**
 * GET /api/golf/clubs/tags - ゴルフ場タグの一覧を取得
 */
export const getAllClubTags = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const repo = createClubTagRepository(db);
	const result = await clubTagService.getClubTags(repo);
	res.json(result);
};

/**
 * POST /api/golf/clubs/tags - ゴルフ場タグを新規作成
 */
export const createClubTag = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = clubTagCreateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid tag data");
	}
	const repo = createClubTagRepository(db);
	const tag = await clubTagService.createClubTag(body.data.name, repo);
	res.status(201).json(tag);
};

/**
 * DELETE /api/golf/clubs/tags/:tagId - ゴルフ場タグを削除
 */
export const deleteClubTag = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = tagIdParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid tag ID parameter");
	}
	const repo = createClubTagRepository(db);
	await clubTagService.deleteClubTag(params.data.tagId, repo);
	res.status(204).send();
};

/**
 * GET /api/golf/clubs/:id/tags - 指定ゴルフ場のタグ一覧を取得
 */
export const getClubTagsByClubId = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createClubTagRepository(db);
	const tags = await clubTagService.getTagsByClubId(params.data.id, repo);
	res.json(tags);
};

/**
 * POST /api/golf/clubs/:id/tags - ゴルフ場にタグを付ける
 */
export const attachTagToClub = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = clubTagAttachBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid tag data");
	}
	const repo = createClubTagRepository(db);
	const relation = await clubTagService.attachTagToClub(
		params.data.id,
		body.data.tag_id,
		repo,
	);
	res.status(201).json(relation);
};

/**
 * DELETE /api/golf/clubs/:id/tags/:tagId - ゴルフ場からタグを外す
 */
export const detachTagFromClub = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idAndTagIdParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createClubTagRepository(db);
	await clubTagService.detachTagFromClub(
		params.data.id,
		params.data.tagId,
		repo,
	);
	res.status(204).send();
};
