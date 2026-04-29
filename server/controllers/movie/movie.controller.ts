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
import { createMovieRepository } from "../../repositories/movie/movie.repository.js";
import * as movieService from "../../services/movie/movie.service.js";

/**
 * GET /api/movie - 動画一覧を取得
 * ?hidden=true のとき隠し動画のみ返す（デフォルト: 通常動画）
 * ?super_secret=true のときスーパーシークレット動画のみ返す
 * ?tag_id=X のとき指定タグが付いた動画のみ返す
 */
export const getAllMovies = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const query = movieQuerySchema.safeParse(req.query);
	if (!query.success) {
		throw new BadRequestError("Invalid query parameters");
	}
	const repo = createMovieRepository(db);
	const result = await movieService.getMovies(
		{
			hidden: query.data.hidden,
			superSecret: query.data.super_secret,
			tagId: query.data.tag_id,
		},
		repo,
	);
	res.json(result);
};

/**
 * GET /api/movie/:id - 指定IDの動画詳細を取得（署名付き再生URL含む）
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} 動画が見つからない場合
 */
export const getMovieById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createMovieRepository(db);
	const movie = await movieService.getMovieById(params.data.id, repo);
	res.json(movie);
};

/**
 * POST /api/movie - 動画を新規登録（メタデータのみ）
 * @throws {BadRequestError} 無効なリクエストボディの場合
 */
export const createMovie = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = movieCreateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid movie data");
	}
	const repo = createMovieRepository(db);
	const movie = await movieService.createMovie(body.data, repo);
	res.status(201).json(movie);
};

/**
 * PUT /api/movie/:id - 動画メタデータを更新
 * @throws {BadRequestError} 無効なIDまたはリクエストボディの場合
 * @throws {NotFoundError} 動画が見つからない場合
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
	const repo = createMovieRepository(db);
	const movie = await movieService.updateMovie(params.data.id, body.data, repo);
	res.json(movie);
};

/**
 * DELETE /api/movie/:id - 動画を削除（DB削除 + R2ファイル削除）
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
	const repo = createMovieRepository(db);
	await movieService.deleteMovie(params.data.id, repo);
	res.status(204).send();
};

/**
 * POST /api/movie/presign - ブラウザからR2へ直接アップロードするための署名付きPUT URLを発行
 * @throws {BadRequestError} 無効なリクエストボディの場合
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
