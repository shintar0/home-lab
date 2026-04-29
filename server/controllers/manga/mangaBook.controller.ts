import type { Request, Response } from "express";
import { z } from "zod";
import {
	mangaBookCreateBodySchema,
	mangaBookUpdateBodySchema,
} from "../../../validations/manga/book.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createMangaBookRepository } from "../../repositories/manga/mangaBook.repository.js";
import * as mangaBookService from "../../services/manga/mangaBook.service.js";

/** bookId パラメータスキーマ */
const bookIdParamSchema = z.object({
	bookId: z.coerce.number().int().positive(),
});

/**
 * GET /api/manga/books - 単行本一覧を取得
 * @returns 単行本の配列
 */
export const getAllMangaBooks = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const result = await mangaBookService.getMangaBooks(
		createMangaBookRepository(db),
	);
	res.json(result);
};

/**
 * POST /api/manga/books - 単行本を新規作成
 * @throws {BadRequestError} 無効なリクエストボディの場合
 * @returns 作成された単行本
 */
export const createMangaBook = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = mangaBookCreateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid book data");
	}
	const book = await mangaBookService.createMangaBook(
		body.data,
		createMangaBookRepository(db),
	);
	res.status(201).json(book);
};

/**
 * DELETE /api/manga/books/:bookId - 単行本を削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} 単行本が見つからない場合
 */
export const deleteMangaBook = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = bookIdParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await mangaBookService.deleteMangaBook(
		params.data.bookId,
		createMangaBookRepository(db),
	);
	res.status(204).send();
};

/**
 * PUT /api/manga/books/:bookId - 単行本を更新（作者・サークル紐づけ変更）
 * @throws {BadRequestError} 無効なIDまたはリクエストボディの場合
 * @throws {NotFoundError} 単行本が見つからない場合
 * @returns 更新された単行本
 */
export const updateMangaBook = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = bookIdParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = mangaBookUpdateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid book data");
	}
	const book = await mangaBookService.updateMangaBook(
		params.data.bookId,
		body.data,
		createMangaBookRepository(db),
	);
	res.json(book);
};
