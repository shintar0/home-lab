import type { Request, Response } from "express";
import { z } from "zod";
import { mangaBookThumbnailCreateBodySchema } from "../../../validations/manga/bookThumbnail.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createMangaBookThumbnailRepository } from "../../repositories/manga/mangaBookThumbnail.repository.js";
import * as bookThumbnailService from "../../services/manga/mangaBookThumbnail.service.js";

/** bookId パラメータスキーマ */
const bookIdParamSchema = z.object({
	bookId: z.coerce.number().int().positive(),
});

/**
 * GET /api/manga/books/:bookId/thumbnail - 単行本サムネイルを取得
 * サムネイルが未登録の場合は null を返す（404にしない）
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @returns サムネイルレコード（thumbnail は base64）、または null
 */
export const getMangaBookThumbnail = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = bookIdParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const result = await bookThumbnailService.getMangaBookThumbnail(
		params.data.bookId,
		createMangaBookThumbnailRepository(db),
	);
	res.json(result);
};

/**
 * POST /api/manga/books/:bookId/thumbnail - 単行本サムネイルを登録・更新
 * @throws {BadRequestError} 無効なIDまたはリクエストボディの場合
 * @throws {NotFoundError} 単行本が見つからない場合
 * @returns 保存されたサムネイルレコード
 */
export const upsertMangaBookThumbnail = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = bookIdParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = mangaBookThumbnailCreateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid thumbnail data");
	}
	const result = await bookThumbnailService.upsertMangaBookThumbnail(
		params.data.bookId,
		body.data,
		createMangaBookThumbnailRepository(db),
	);
	res.status(201).json(result);
};

/**
 * DELETE /api/manga/books/:bookId/thumbnail - 単行本サムネイルを削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} サムネイルが存在しない場合
 */
export const deleteMangaBookThumbnail = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = bookIdParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await bookThumbnailService.deleteMangaBookThumbnail(
		params.data.bookId,
		createMangaBookThumbnailRepository(db),
	);
	res.status(204).send();
};
