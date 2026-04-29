import type { Request, Response } from "express";
import { z } from "zod";
import {
	bookmarkTagAttachBodySchema,
	bookmarkTagCreateBodySchema,
	bookmarkTagQuerySchema,
} from "../../../validations/bookmark/tag.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createBookmarkTagRepository } from "../../repositories/bookmark/bookmarkTag.repository.js";
import * as bookmarkTagService from "../../services/bookmark/bookmarkTag.service.js";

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
 * GET /api/bookmarks/tags - ブックマークタグ一覧を取得（表示モードで絞り込み）
 * @returns タグの配列
 */
export const getAllBookmarkTags = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const query = bookmarkTagQuerySchema.safeParse(req.query);
	if (!query.success) {
		throw new BadRequestError("Invalid query parameters");
	}
	const result = await bookmarkTagService.getBookmarkTags(
		query.data.hidden,
		createBookmarkTagRepository(db),
	);
	res.json(result);
};

/**
 * POST /api/bookmarks/tags - ブックマークタグを新規作成
 * @throws {BadRequestError} 無効なリクエストボディの場合
 * @returns 作成されたタグ
 */
export const createBookmarkTag = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = bookmarkTagCreateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid tag data");
	}
	const tag = await bookmarkTagService.createBookmarkTag(
		body.data.name,
		createBookmarkTagRepository(db),
	);
	res.status(201).json(tag);
};

/**
 * DELETE /api/bookmarks/tags/:tagId - ブックマークタグを削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} タグが見つからない場合
 */
export const deleteBookmarkTag = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = tagIdParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid tag ID parameter");
	}
	await bookmarkTagService.deleteBookmarkTag(
		params.data.tagId,
		createBookmarkTagRepository(db),
	);
	res.status(204).send();
};

/**
 * GET /api/bookmarks/:id/tags - 指定ブックマークのタグ一覧を取得
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @returns タグの配列
 */
export const getBookmarkTagsByBookmarkId = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const tags = await bookmarkTagService.getTagsByBookmarkId(
		params.data.id,
		createBookmarkTagRepository(db),
	);
	res.json(tags);
};

/**
 * POST /api/bookmarks/:id/tags - ブックマークにタグを付ける
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @returns 作成された紐付けレコード
 */
export const attachTagToBookmark = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = bookmarkTagAttachBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid tag attach data");
	}
	const result = await bookmarkTagService.attachTagToBookmark(
		params.data.id,
		body.data.tag_id,
		createBookmarkTagRepository(db),
	);
	res.status(201).json(result);
};

/**
 * DELETE /api/bookmarks/:id/tags/:tagId - ブックマークからタグを外す
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} 紐付けが見つからない場合
 */
export const detachTagFromBookmark = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idAndTagIdParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await bookmarkTagService.detachTagFromBookmark(
		params.data.id,
		params.data.tagId,
		createBookmarkTagRepository(db),
	);
	res.status(204).send();
};
