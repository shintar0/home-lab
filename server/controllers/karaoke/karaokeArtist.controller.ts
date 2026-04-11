import type { Request, Response } from "express";
import { z } from "zod";
import { karaokeArtistCreateBodySchema } from "../../../validations/karaoke/artist.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import * as karaokeArtistService from "../../services/karaoke/karaokeArtist.service.js";

/** artistId のみのルートパラメータスキーマ */
const artistIdParamSchema = z.object({
	artistId: z.coerce.number().int().positive(),
});

/**
 * GET /api/karaoke/artists - アーティスト一覧を取得
 * @returns アーティストの配列
 */
export const getAllKaraokeArtists = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const result = await karaokeArtistService.getKaraokeArtists(db);
	res.json(result);
};

/**
 * POST /api/karaoke/artists - アーティストを新規作成
 * @throws {BadRequestError} 無効なリクエストボディの場合
 * @returns 作成されたアーティスト
 */
export const createKaraokeArtist = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = karaokeArtistCreateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid artist data");
	}
	const artist = await karaokeArtistService.createKaraokeArtist(
		body.data.name,
		db,
	);
	res.status(201).json(artist);
};

/**
 * DELETE /api/karaoke/artists/:artistId - アーティストを削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} アーティストが見つからない場合
 */
export const deleteKaraokeArtist = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = artistIdParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid artist ID parameter");
	}
	await karaokeArtistService.deleteKaraokeArtist(params.data.artistId, db);
	res.status(204).send();
};
