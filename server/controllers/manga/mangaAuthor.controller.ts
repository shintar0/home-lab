import type { Request, Response } from "express";
import { mangaAuthorCreateBodySchema } from "../../../validations/manga/author.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createMangaAuthorRepository } from "../../repositories/manga/mangaAuthor.repository.js";
import * as mangaAuthorService from "../../services/manga/mangaAuthor.service.js";

/**
 * GET /api/manga/authors - 作者一覧を取得
 * @returns 作者の配列
 */
export const getAllMangaAuthors = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const result = await mangaAuthorService.getMangaAuthors(
		createMangaAuthorRepository(db),
	);
	res.json(result);
};

/**
 * POST /api/manga/authors - 作者を新規作成
 * @throws {BadRequestError} 無効なリクエストボディの場合
 * @returns 作成された作者
 */
export const createMangaAuthor = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = mangaAuthorCreateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid author data");
	}
	const author = await mangaAuthorService.createMangaAuthor(
		body.data,
		createMangaAuthorRepository(db),
	);
	res.status(201).json(author);
};

/**
 * DELETE /api/manga/authors/:authorId - 作者を削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} 作者が見つからない場合
 */
export const deleteMangaAuthor = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse({ id: req.params.authorId });
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await mangaAuthorService.deleteMangaAuthor(
		params.data.id,
		createMangaAuthorRepository(db),
	);
	res.status(204).send();
};
