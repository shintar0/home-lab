import type { Request, Response } from "express";
import { dayContentSchema } from "../../../validations/anniversary/days.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createDaysRepository } from "../../repositories/anniversary/days.repository.js";
import * as daysService from "../../services/anniversary/days.service.js";

/**
 * GET /api/anniversary/next - 今日以降で最も近い記念日を取得
 * @returns 直近の記念日（ジャンル付き＋残り日数）、なければnull
 */
export const getNextAnniversaryDay = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const repo = createDaysRepository(db);
	const result = await daysService.getNextAnniversaryDay(repo);
	res.json(result);
};

/**
 * GET /api/anniversary/days - 全記念日を取得（ジャンル付き）
 * @returns 全記念日の配列
 */
export const getAllAnniversaryDays = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const repo = createDaysRepository(db);
	const result = await daysService.getAnniversaryDays(repo);
	res.json(result);
};

/**
 * GET /api/anniversary/days/month/:month?year=YYYY - 指定月・年の記念日を取得（ジャンル付き）
 * @throws {BadRequestError} 無効な月パラメータの場合
 * @returns 指定月の記念日の配列
 */
export const getAnniversaryDaysByMonth = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const month = Number(req.params.month);
	if (!Number.isInteger(month) || month < 1 || month > 12) {
		throw new BadRequestError("Invalid month parameter. Must be 1-12.");
	}
	const year = Number(req.query.year ?? new Date().getFullYear());
	if (!Number.isInteger(year) || year < 1) {
		throw new BadRequestError("Invalid year parameter.");
	}
	const repo = createDaysRepository(db);
	const result = await daysService.getAnniversaryDaysByMonth(month, year, repo);
	res.json(result);
};

/**
 * GET /api/anniversary/days/:id - 指定IDの記念日を取得（ジャンル付き）
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} 記念日が見つからない場合
 * @returns 指定IDの記念日
 */
export const getAnniversaryDayById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createDaysRepository(db);
	const result = await daysService.getAnniversaryDayById(params.data.id, repo);
	res.json(result);
};

/**
 * POST /api/anniversary/days - 新しい記念日を作成
 * @throws {BadRequestError} 無効な記念日データの場合
 * @returns 作成された記念日
 */
export const createAnniversaryDay = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = dayContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid day data");
	}
	const repo = createDaysRepository(db);
	const created = await daysService.createAnniversaryDay(
		{
			...body.data,
			end_date: body.data.end_date ?? null,
			repeat_type: body.data.repeat_type ?? null,
			memo: body.data.memo ?? null,
		},
		repo,
	);
	res.status(201).json(created);
};

/**
 * PUT /api/anniversary/days/:id - 指定IDの記念日を更新
 * @throws {BadRequestError} 無効なIDパラメータまたは記念日データの場合
 * @throws {NotFoundError} 記念日が見つからない場合
 * @returns 更新された記念日
 */
export const updateAnniversaryDay = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = dayContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid day data");
	}
	const repo = createDaysRepository(db);
	const updated = await daysService.updateAnniversaryDay(
		params.data.id,
		{
			...body.data,
			end_date: body.data.end_date ?? null,
			repeat_type: body.data.repeat_type ?? null,
			memo: body.data.memo ?? null,
		},
		repo,
	);
	res.json(updated);
};

/**
 * DELETE /api/anniversary/days/:id - 指定IDの記念日を削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} 記念日が見つからない場合
 */
export const deleteAnniversaryDay = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createDaysRepository(db);
	await daysService.deleteAnniversaryDay(params.data.id, repo);
	res.status(204).send();
};
