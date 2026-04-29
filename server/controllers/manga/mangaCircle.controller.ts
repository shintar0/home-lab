import type { Request, Response } from "express";
import { mangaCircleCreateBodySchema } from "../../../validations/manga/circle.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createMangaCircleRepository } from "../../repositories/manga/mangaCircle.repository.js";
import * as mangaCircleService from "../../services/manga/mangaCircle.service.js";

/**
 * GET /api/manga/circles - サークル一覧を取得
 * @returns サークルの配列
 */
export const getAllMangaCircles = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const result = await mangaCircleService.getMangaCircles(
		createMangaCircleRepository(db),
	);
	res.json(result);
};

/**
 * POST /api/manga/circles - サークルを新規作成
 * @throws {BadRequestError} 無効なリクエストボディの場合
 * @returns 作成されたサークル
 */
export const createMangaCircle = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = mangaCircleCreateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid circle data");
	}
	const circle = await mangaCircleService.createMangaCircle(
		body.data,
		createMangaCircleRepository(db),
	);
	res.status(201).json(circle);
};

/**
 * DELETE /api/manga/circles/:circleId - サークルを削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} サークルが見つからない場合
 */
export const deleteMangaCircle = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse({ id: req.params.circleId });
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await mangaCircleService.deleteMangaCircle(
		params.data.id,
		createMangaCircleRepository(db),
	);
	res.status(204).send();
};
