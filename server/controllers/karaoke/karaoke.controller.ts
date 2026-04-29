import type { Request, Response } from "express";
import {
	karaokeCreateBodySchema,
	karaokeQuerySchema,
	karaokeUpdateBodySchema,
} from "../../../validations/karaoke/song.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createKaraokeRepository } from "../../repositories/karaoke/karaoke.repository.js";
import * as karaokeService from "../../services/karaoke/karaoke.service.js";

/**
 * GET /api/karaoke - カラオケ曲一覧を取得
 * ?situation_id=X のとき指定シチュエーションが付いた曲のみ返す
 * ?artist_id=X のとき指定アーティストの曲のみ返す
 */
export const getAllKaraokeSongs = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const query = karaokeQuerySchema.safeParse(req.query);
	if (!query.success) {
		throw new BadRequestError("Invalid query parameters");
	}
	const repo = createKaraokeRepository(db);
	const result = await karaokeService.getKaraokeSongs(
		{ situationId: query.data.situation_id, artistId: query.data.artist_id },
		repo,
	);
	res.json(result);
};

/**
 * GET /api/karaoke/:id - 指定IDのカラオケ曲詳細を取得
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} 曲が見つからない場合
 */
export const getKaraokeSongById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createKaraokeRepository(db);
	const song = await karaokeService.getKaraokeSongById(params.data.id, repo);
	res.json(song);
};

/**
 * POST /api/karaoke - カラオケ曲を新規登録
 * @throws {BadRequestError} 無効なリクエストボディの場合
 */
export const createKaraokeSong = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = karaokeCreateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid karaoke song data");
	}
	const repo = createKaraokeRepository(db);
	const song = await karaokeService.createKaraokeSong(body.data, repo);
	res.status(201).json(song);
};

/**
 * PUT /api/karaoke/:id - カラオケ曲を更新
 * @throws {BadRequestError} 無効なIDまたはリクエストボディの場合
 * @throws {NotFoundError} 曲が見つからない場合
 */
export const updateKaraokeSong = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = karaokeUpdateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid karaoke song data");
	}
	const repo = createKaraokeRepository(db);
	const song = await karaokeService.updateKaraokeSong(
		params.data.id,
		body.data,
		repo,
	);
	res.json(song);
};

/**
 * DELETE /api/karaoke/:id - カラオケ曲を削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} 曲が見つからない場合
 */
export const deleteKaraokeSong = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createKaraokeRepository(db);
	await karaokeService.deleteKaraokeSong(params.data.id, repo);
	res.status(204).send();
};
