import type { Request, Response } from "express";
import {
	bookmarkCreateBodySchema,
	bookmarkQuerySchema,
	bookmarkUpdateBodySchema,
} from "../../../validations/bookmark/bookmarks.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createBookmarksRepository } from "../../repositories/bookmark/bookmarks.repository.js";
import * as bookmarksService from "../../services/bookmark/bookmarks.service.js";

/**
 * GET /api/bookmarks - ブックマーク一覧を取得
 * ?hidden=true のとき隠しブックマークのみ返す（デフォルト: 通常ブックマーク）
 * @returns ブックマークの配列
 */
export const getAllBookmarks = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const query = bookmarkQuerySchema.safeParse(req.query);
	if (!query.success) {
		throw new BadRequestError("Invalid query parameters");
	}
	const repo = createBookmarksRepository(db);
	const result = await bookmarksService.getBookmarks(
		{ hidden: query.data.hidden, tagId: query.data.tag_id },
		repo,
	);
	res.json(result);
};

/**
 * GET /api/bookmarks/:id - 指定IDのブックマークを取得
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} ブックマークが見つからない場合
 * @returns ブックマーク
 */
export const getBookmarkById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createBookmarksRepository(db);
	const bookmark = await bookmarksService.getBookmarkById(params.data.id, repo);
	res.json(bookmark);
};

/**
 * GET /api/bookmarks/fetch-meta?url=... - URLのOGPメタ情報を取得
 * 新規作成時のタイトル・サムネイル自動取得に利用
 * @throws {BadRequestError} urlクエリがない場合
 * @returns { title, thumbnail_url }
 */
export const fetchMeta = async (req: Request, res: Response): Promise<void> => {
	const url = req.query.url;
	if (!url || typeof url !== "string") {
		throw new BadRequestError("url query parameter is required");
	}
	// URLとして有効か簡易確認
	try {
		new URL(url);
	} catch {
		throw new BadRequestError("Invalid URL");
	}
	const meta = await bookmarksService.fetchUrlMeta(url);
	res.json(meta);
};

/**
 * POST /api/bookmarks - ブックマークを新規作成
 * URLからOGPメタ情報を自動取得してタイトル・サムネイルをセット
 * @throws {BadRequestError} 無効なリクエストボディの場合
 * @returns 作成されたブックマーク
 */
export const createBookmark = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = bookmarkCreateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid bookmark data");
	}
	const meta = await bookmarksService.fetchUrlMeta(body.data.url);
	const repo = createBookmarksRepository(db);
	const bookmark = await bookmarksService.createBookmark(body.data, meta, repo);
	res.status(201).json(bookmark);
};

/**
 * PUT /api/bookmarks/:id - ブックマークを更新（タイトル・タグ編集可）
 * @throws {BadRequestError} 無効なIDパラメータまたはリクエストボディの場合
 * @throws {NotFoundError} ブックマークが見つからない場合
 * @returns 更新されたブックマーク
 */
export const updateBookmark = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = bookmarkUpdateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid bookmark data");
	}
	const repo = createBookmarksRepository(db);
	const bookmark = await bookmarksService.updateBookmark(
		params.data.id,
		body.data,
		repo,
	);
	res.json(bookmark);
};

/**
 * DELETE /api/bookmarks/:id - ブックマークを削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} ブックマークが見つからない場合
 */
export const deleteBookmark = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createBookmarksRepository(db);
	await bookmarksService.deleteBookmark(params.data.id, repo);
	res.status(204).send();
};
