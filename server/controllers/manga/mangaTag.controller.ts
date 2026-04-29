import type { Request, Response } from "express";
import { z } from "zod";
import {
	mangaTagAttachBodySchema,
	mangaTagCreateBodySchema,
	mangaTagQuerySchema,
} from "../../../validations/manga/tag.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createMangaTagRepository } from "../../repositories/manga/mangaTag.repository.js";
import * as mangaTagService from "../../services/manga/mangaTag.service.js";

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
 * GET /api/manga/tags - 漫画タグ一覧を取得（表示モードで絞り込み）
 * @returns タグの配列
 */
export const getAllMangaTags = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const query = mangaTagQuerySchema.safeParse(req.query);
	if (!query.success) {
		throw new BadRequestError("Invalid query parameters");
	}
	const result = await mangaTagService.getMangaTags(
		query.data.hidden,
		query.data.super_secret,
		createMangaTagRepository(db),
	);
	res.json(result);
};

/**
 * POST /api/manga/tags - 漫画タグを新規作成
 * @throws {BadRequestError} 無効なリクエストボディの場合
 * @returns 作成されたタグ
 */
export const createMangaTag = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = mangaTagCreateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid tag data");
	}
	const tag = await mangaTagService.createMangaTag(
		body.data.name,
		createMangaTagRepository(db),
	);
	res.status(201).json(tag);
};

/**
 * DELETE /api/manga/tags/:tagId - 漫画タグを削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} タグが見つからない場合
 */
export const deleteMangaTag = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = tagIdParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid tag ID parameter");
	}
	await mangaTagService.deleteMangaTag(
		params.data.tagId,
		createMangaTagRepository(db),
	);
	res.status(204).send();
};

/**
 * GET /api/manga/:id/tags - 指定漫画のタグ一覧を取得
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @returns タグの配列
 */
export const getMangaTagsByMangaId = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const tags = await mangaTagService.getTagsByMangaId(
		params.data.id,
		createMangaTagRepository(db),
	);
	res.json(tags);
};

/**
 * POST /api/manga/:id/tags - 漫画にタグを付ける
 * @throws {BadRequestError} 無効なIDパラメータまたはリクエストボディの場合
 * @returns 作成された紐付けレコード
 */
export const attachTagToManga = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = mangaTagAttachBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid tag data");
	}
	const relation = await mangaTagService.attachTagToManga(
		params.data.id,
		body.data.tag_id,
		createMangaTagRepository(db),
	);
	res.status(201).json(relation);
};

/**
 * DELETE /api/manga/:id/tags/:tagId - 漫画からタグを外す
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} 紐付けが見つからない場合
 */
export const detachTagFromManga = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idAndTagIdParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await mangaTagService.detachTagFromManga(
		params.data.id,
		params.data.tagId,
		createMangaTagRepository(db),
	);
	res.status(204).send();
};
