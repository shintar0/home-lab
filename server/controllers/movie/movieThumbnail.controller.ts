import type { Request, Response } from "express";
import { movieThumbnailCreateBodySchema } from "../../../validations/movie/thumbnail.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import * as thumbnailService from "../../services/movie/movieThumbnail.service.js";

/**
 * GET /api/movie/:id/thumbnail - 動画のサムネイルを取得
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} サムネイルが存在しない場合
 * @returns サムネイルレコード（thumbnail は base64 WebP）
 */
export const getMovieThumbnail = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const result = await thumbnailService.getMovieThumbnail(params.data.id, db);
	res.json(result);
};

/**
 * POST /api/movie/:id/thumbnail - 動画のサムネイルを生成・保存
 * 指定秒数のフレームをffmpegで抽出してWebPに変換し、DBへupsertする
 * @throws {BadRequestError} 無効なIDまたはリクエストボディの場合
 * @throws {NotFoundError} 動画が見つからない場合
 * @returns 保存されたサムネイルレコード
 */
export const upsertMovieThumbnail = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = movieThumbnailCreateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid thumbnail data");
	}
	const result = await thumbnailService.upsertMovieThumbnail(
		params.data.id,
		body.data.source_sec,
		body.data.crop_position,
		db,
	);
	res.status(201).json(result);
};

/**
 * DELETE /api/movie/:id/thumbnail - 動画のサムネイルを削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} サムネイルが存在しない場合
 */
export const deleteMovieThumbnail = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await thumbnailService.deleteMovieThumbnail(params.data.id, db);
	res.status(204).send();
};
