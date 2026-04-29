import type { Request, Response } from "express";
import { z } from "zod";
import {
	movieTagAttachBodySchema,
	movieTagCreateBodySchema,
	movieTagQuerySchema,
} from "../../../validations/movie/tag.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createMovieTagRepository } from "../../repositories/movie/movieTag.repository.js";
import * as movieTagService from "../../services/movie/movieTag.service.js";

/** :id と :tagId を両方持つルートパラメータスキーマ */
const idAndTagIdParamSchema = z.object({
	id: z.coerce.number().int().positive(),
	tagId: z.coerce.number().int().positive(),
});

/** タグIDのみのルートパラメータスキーマ */
const tagIdParamSchema = z.object({
	tagId: z.coerce.number().int().positive(),
});

/**
 * GET /api/movie/tags - 動画タグ一覧を取得（表示モードで絞り込み）
 */
export const getAllMovieTags = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const query = movieTagQuerySchema.safeParse(req.query);
	if (!query.success) {
		throw new BadRequestError("Invalid query parameters");
	}
	const repo = createMovieTagRepository(db);
	const result = await movieTagService.getMovieTags(
		{ hidden: query.data.hidden, superSecret: query.data.super_secret },
		repo,
	);
	res.json(result);
};

/**
 * POST /api/movie/tags - 動画タグを新規作成
 * @throws {BadRequestError} 無効なリクエストボディの場合
 */
export const createMovieTag = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = movieTagCreateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid tag data");
	}
	const repo = createMovieTagRepository(db);
	const tag = await movieTagService.createMovieTag(body.data.name, repo);
	res.status(201).json(tag);
};

/**
 * DELETE /api/movie/tags/:tagId - 動画タグを削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} タグが見つからない場合
 */
export const deleteMovieTag = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = tagIdParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid tag ID parameter");
	}
	const repo = createMovieTagRepository(db);
	await movieTagService.deleteMovieTag(params.data.tagId, repo);
	res.status(204).send();
};

/**
 * GET /api/movie/:id/tags - 指定動画のタグ一覧を取得
 * @throws {BadRequestError} 無効なIDパラメータの場合
 */
export const getMovieTagsByMovieId = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createMovieTagRepository(db);
	const tags = await movieTagService.getTagsByMovieId(params.data.id, repo);
	res.json(tags);
};

/**
 * POST /api/movie/:id/tags - 動画にタグを付ける
 * @throws {BadRequestError} 無効なIDパラメータまたはリクエストボディの場合
 */
export const attachTagToMovie = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = movieTagAttachBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid tag data");
	}
	const repo = createMovieTagRepository(db);
	const relation = await movieTagService.attachTagToMovie(
		params.data.id,
		body.data.tag_id,
		repo,
	);
	res.status(201).json(relation);
};

/**
 * DELETE /api/movie/:id/tags/:tagId - 動画からタグを外す
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} 紐付けが見つからない場合
 */
export const detachTagFromMovie = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idAndTagIdParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createMovieTagRepository(db);
	await movieTagService.detachTagFromMovie(
		params.data.id,
		params.data.tagId,
		repo,
	);
	res.status(204).send();
};
