import type { Request, Response } from "express";
import { myClubContentSchema } from "../../../validations/golf/my-clubs.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import * as myClubsService from "../../services/golf/my-clubs.service.js";

/**
 * GET /api/golf/my-clubs - 全マイクラブを取得
 */
export const getAllMyClubs = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const clubs = await myClubsService.getMyClubs(db);
	res.json(clubs);
};

/**
 * GET /api/golf/my-clubs/:id - 指定IDのマイクラブを取得
 */
export const getMyClubById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const club = await myClubsService.getMyClubById(params.data.id, db);
	res.json(club);
};

/**
 * POST /api/golf/my-clubs - 新しいマイクラブを作成
 */
export const createMyClub = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = myClubContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid my-club data");
	}
	const created = await myClubsService.createMyClub(body.data, db);
	res.status(201).json(created);
};

/**
 * PUT /api/golf/my-clubs/:id - 指定IDのマイクラブを更新
 */
export const updateMyClub = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = myClubContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid my-club data");
	}
	const updated = await myClubsService.updateMyClub(
		params.data.id,
		body.data,
		db,
	);
	res.json(updated);
};

/**
 * DELETE /api/golf/my-clubs/:id - 指定IDのマイクラブを削除
 */
export const deleteMyClub = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await myClubsService.deleteMyClub(params.data.id, db);
	res.status(204).send();
};
