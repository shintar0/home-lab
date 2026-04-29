import type { Request, Response } from "express";
import { clubContentSchema } from "../../../validations/golf/clubs.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createClubsRepository } from "../../repositories/golf/clubs.repository.js";
import * as clubsService from "../../services/golf/clubs.service.js";

/**
 * GET /api/golf/clubs - 全ゴルフ場を取得
 */
export const getAllClubs = async (_: Request, res: Response): Promise<void> => {
	const repo = createClubsRepository(db);
	const clubs = await clubsService.getClubs(repo);
	res.json(clubs);
};

/**
 * GET /api/golf/clubs/:id - 指定IDのゴルフ場を取得
 */
export const getClubById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createClubsRepository(db);
	const club = await clubsService.getClubById(params.data.id, repo);
	res.json(club);
};

/**
 * POST /api/golf/clubs - 新しいゴルフ場を作成
 */
export const createClub = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = clubContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid club data");
	}
	const repo = createClubsRepository(db);
	const createdClub = await clubsService.createClub(body.data, repo);
	res.status(201).json(createdClub);
};

/**
 * PUT /api/golf/clubs/:id - 指定IDのゴルフ場を更新
 */
export const updateClub = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = clubContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid club data");
	}
	const repo = createClubsRepository(db);
	const updatedClub = await clubsService.updateClub(
		params.data.id,
		body.data,
		repo,
	);
	res.json(updatedClub);
};

/**
 * DELETE /api/golf/clubs/:id - 指定IDのゴルフ場を削除
 */
export const deleteClub = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createClubsRepository(db);
	await clubsService.deleteClub(params.data.id, repo);
	res.status(204).send();
};
