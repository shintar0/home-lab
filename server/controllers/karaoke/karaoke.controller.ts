import type { Request, Response } from "express";
import {
	karaokeCreateBodySchema,
	karaokeQuerySchema,
	karaokeUpdateBodySchema,
} from "../../../validations/karaoke/song.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import * as karaokeService from "../../services/karaoke/karaoke.service.js";

/**
 * GET /api/karaoke - カラオケ曲一覧を取得
 * ?situation_id=X のとき指定シチュエーションが付いた曲のみ返す
 * ?artist_id=X のとき指定アーティストの曲のみ返す
 * @returns アーティスト・シチュエーション付き曲の配列
 */
export const getAllKaraokeSongs = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const query = karaokeQuerySchema.safeParse(req.query);
	if (!query.success) {
		throw new BadRequestError("Invalid query parameters");
	}
	const result = await karaokeService.getKaraokeSongs(
		db,
		query.data.situation_id,
		query.data.artist_id,
	);
	res.json(result);
};

/**
 * GET /api/karaoke/:id - 指定IDのカラオケ曲詳細を取得
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} 曲が見つからない場合
 * @returns アーティスト・シチュエーション付き曲の詳細
 */
export const getKaraokeSongById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const song = await karaokeService.getKaraokeSongById(params.data.id, db);
	res.json(song);
};

/**
 * POST /api/karaoke - カラオケ曲を新規登録
 * @throws {BadRequestError} 無効なリクエストボディの場合
 * @returns 作成された曲
 */
export const createKaraokeSong = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = karaokeCreateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid karaoke song data");
	}
	const song = await karaokeService.createKaraokeSong(body.data, db);
	res.status(201).json(song);
};

/**
 * PUT /api/karaoke/:id - カラオケ曲を更新
 * @throws {BadRequestError} 無効なIDまたはリクエストボディの場合
 * @throws {NotFoundError} 曲が見つからない場合
 * @returns 更新された曲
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
	const song = await karaokeService.updateKaraokeSong(
		params.data.id,
		body.data,
		db,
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
	await karaokeService.deleteKaraokeSong(params.data.id, db);
	res.status(204).send();
};
