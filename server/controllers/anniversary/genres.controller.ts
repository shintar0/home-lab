import type { Request, Response } from "express";
import { genreContentSchema } from "../../../validations/anniversary/genres.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import * as genresService from "../../services/anniversary/genres.service.js";

/**
 * GET /api/anniversary/genres - 全ジャンルを取得
 * @returns 全ジャンルの配列
 */
export const getAllAnniversaryGenres = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const result = await genresService.getAnniversaryGenres(db);
	res.json(result);
};

/**
 * GET /api/anniversary/genres/:id - 指定IDのジャンルを取得
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} ジャンルが見つからない場合
 * @returns 指定IDのジャンル
 */
export const getAnniversaryGenreById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const result = await genresService.getAnniversaryGenreById(
		params.data.id,
		db,
	);
	res.json(result);
};

/**
 * POST /api/anniversary/genres - 新しいジャンルを作成
 * @throws {BadRequestError} 無効なジャンルデータの場合
 * @returns 作成されたジャンル
 */
export const createAnniversaryGenre = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = genreContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid genre data");
	}
	const created = await genresService.createAnniversaryGenre(body.data, db);
	res.status(201).json(created);
};

/**
 * PUT /api/anniversary/genres/:id - 指定IDのジャンルを更新
 * @throws {BadRequestError} 無効なIDパラメータまたはジャンルデータの場合
 * @throws {NotFoundError} ジャンルが見つからない場合
 * @returns 更新されたジャンル
 */
export const updateAnniversaryGenre = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = genreContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid genre data");
	}
	const updated = await genresService.updateAnniversaryGenre(
		params.data.id,
		body.data,
		db,
	);
	res.json(updated);
};

/**
 * DELETE /api/anniversary/genres/:id - 指定IDのジャンルを削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} ジャンルが見つからない場合
 */
export const deleteAnniversaryGenre = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await genresService.deleteAnniversaryGenre(params.data.id, db);
	res.status(204).send();
};
