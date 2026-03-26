import type { Request, Response } from "express";
import {
	movieCreateBodySchema,
	moviePresignBodySchema,
	movieQuerySchema,
	movieUpdateBodySchema,
} from "../../../validations/movie/movie.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { getPutPresignedUrl } from "../../lib/r2.js";
import * as movieService from "../../services/movie/movie.service.js";

/**
 * GET /api/movie - 動画一覧を取得
 * ?hidden=true のとき隠し動画のみ返す（デフォルト: 通常動画）
 * ?super_secret=true のときスーパーシークレット動画のみ返す
 * ?tag_id=X のとき指定タグが付いた動画のみ返す
 * @returns タグ付き動画の配列
 */
export const getAllMovies = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const query = movieQuerySchema.safeParse(req.query);
	if (!query.success) {
		throw new BadRequestError("Invalid query parameters");
	}
	const result = await movieService.getMovies(
		query.data.hidden,
		query.data.super_secret,
		db,
		query.data.tag_id,
	);
	res.json(result);
};

/**
 * GET /api/movie/:id - 指定IDの動画詳細を取得（署名付き再生URL含む）
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} 動画が見つからない場合
 * @returns 動画詳細（play_urlを含む）
 */
export const getMovieById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const movie = await movieService.getMovieById(params.data.id, db);
	res.json(movie);
};

/**
 * POST /api/movie - 動画を新規登録（メタデータのみ）
 * @throws {BadRequestError} 無効なリクエストボディの場合
 * @returns 作成された動画
 */
export const createMovie = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = movieCreateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid movie data");
	}
	const movie = await movieService.createMovie(body.data, db);
	res.status(201).json(movie);
};

/**
 * PUT /api/movie/:id - 動画メタデータを更新
 * @throws {BadRequestError} 無効なIDまたはリクエストボディの場合
 * @throws {NotFoundError} 動画が見つからない場合
 * @returns 更新された動画
 */
export const updateMovie = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = movieUpdateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid movie data");
	}
	const movie = await movieService.updateMovie(params.data.id, body.data, db);
	res.json(movie);
};

/**
 * DELETE /api/movie/:id - 動画を削除（メタデータのみ、R2ファイルは残る）
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} 動画が見つからない場合
 */
export const deleteMovie = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await movieService.deleteMovie(params.data.id, db);
	res.status(204).send();
};

/**
 * POST /api/movie/presign - ブラウザからR2へ直接アップロードするための署名付きPUT URLを発行
 * @throws {BadRequestError} 無効なリクエストボディの場合
 * @returns { url: string } 署名付きPUT URL
 */
export const presignMovieUpload = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = moviePresignBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid presign request");
	}
	const url = await getPutPresignedUrl(
		body.data.r2_key,
		"video/mp4",
		undefined,
		process.env.R2_MEDIA_BUCKET,
	);
	res.json({ url });
};
