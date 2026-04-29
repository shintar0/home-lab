import type { Request, Response } from "express";
import { dayGenreContentSchema } from "../../../validations/anniversary/dayGenres.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createDayGenresRepository } from "../../repositories/anniversary/dayGenres.repository.js";
import * as dayGenresService from "../../services/anniversary/dayGenres.service.js";

/**
 * GET /api/anniversary/days/:dayId/genres - 指定記念日のジャンル紐付け一覧を取得
 * @throws {BadRequestError} 無効なdayIdパラメータの場合
 * @returns ジャンル紐付けの配列
 */
export const getDayGenresByDayId = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse({ id: req.params.dayId });
	if (!params.success) {
		throw new BadRequestError("Invalid dayId parameter");
	}
	const repo = createDayGenresRepository(db);
	const result = await dayGenresService.getAnniversaryDayGenresByDayId(
		params.data.id,
		repo,
	);
	res.json(result);
};

/**
 * POST /api/anniversary/day-genres - 記念日とジャンルを紐付け
 * @throws {BadRequestError} 無効なデータの場合
 * @returns 作成された紐付け
 */
export const createDayGenre = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = dayGenreContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid day-genre data");
	}
	const repo = createDayGenresRepository(db);
	const created = await dayGenresService.createAnniversaryDayGenre(
		body.data,
		repo,
	);
	res.status(201).json(created);
};

/**
 * DELETE /api/anniversary/day-genres/:id - 指定IDの紐付けを削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} 紐付けが見つからない場合
 */
export const deleteDayGenre = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createDayGenresRepository(db);
	await dayGenresService.deleteAnniversaryDayGenre(params.data.id, repo);
	res.status(204).send();
};
