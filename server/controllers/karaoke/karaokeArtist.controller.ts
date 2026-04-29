import type { Request, Response } from "express";
import { z } from "zod";
import { karaokeArtistCreateBodySchema } from "../../../validations/karaoke/artist.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createKaraokeArtistRepository } from "../../repositories/karaoke/karaokeArtist.repository.js";
import * as karaokeArtistService from "../../services/karaoke/karaokeArtist.service.js";

/** artistId のみのルートパラメータスキーマ */
const artistIdParamSchema = z.object({
	artistId: z.coerce.number().int().positive(),
});

/**
 * GET /api/karaoke/artists - アーティスト一覧を取得
 */
export const getAllKaraokeArtists = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const repo = createKaraokeArtistRepository(db);
	const result = await karaokeArtistService.getKaraokeArtists(repo);
	res.json(result);
};

/**
 * POST /api/karaoke/artists - アーティストを新規作成
 * @throws {BadRequestError} 無効なリクエストボディの場合
 */
export const createKaraokeArtist = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = karaokeArtistCreateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid artist data");
	}
	const repo = createKaraokeArtistRepository(db);
	const artist = await karaokeArtistService.createKaraokeArtist(
		body.data.name,
		repo,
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
	const repo = createKaraokeArtistRepository(db);
	await karaokeArtistService.deleteKaraokeArtist(params.data.artistId, repo);
	res.status(204).send();
};
