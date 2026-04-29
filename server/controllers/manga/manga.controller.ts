import type { Request, Response } from "express";
import {
	mangaCreateBodySchema,
	mangaPresignBodySchema,
	mangaQuerySchema,
	mangaUpdateBodySchema,
} from "../../../validations/manga/manga.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { getPutPresignedUrl } from "../../lib/r2.js";
import { createMangaRepository } from "../../repositories/manga/manga.repository.js";
import * as mangaService from "../../services/manga/manga.service.js";

/**
 * GET /api/manga - 漫画一覧を取得
 * ?hidden=true のとき隠し漫画のみ返す（デフォルト: 通常漫画）
 * ?super_secret=true のときスーパーシークレット漫画のみ返す
 * ?tag_id=X のとき指定タグが付いた漫画のみ返す
 * @returns タグ付き漫画の配列
 */
export const getAllMangas = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const query = mangaQuerySchema.safeParse(req.query);
	if (!query.success) {
		throw new BadRequestError("Invalid query parameters");
	}
	const repo = createMangaRepository(db);
	const result = await mangaService.getMangas(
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
 * GET /api/manga/:id - 指定IDの漫画詳細を取得（ページURLリスト含む）
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} 漫画が見つからない場合
 * @returns 漫画詳細（page_urlsを含む）
 */
export const getMangaById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createMangaRepository(db);
	const manga = await mangaService.getMangaById(params.data.id, repo);
	res.json(manga);
};

/**
 * POST /api/manga - 漫画を新規登録（メタデータのみ）
 * @throws {BadRequestError} 無効なリクエストボディの場合
 * @returns 作成された漫画
 */
export const createManga = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = mangaCreateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid manga data");
	}
	const repo = createMangaRepository(db);
	const manga = await mangaService.createManga(body.data, repo);
	res.status(201).json(manga);
};

/**
 * PUT /api/manga/:id - 漫画メタデータを更新
 * @throws {BadRequestError} 無効なIDまたはリクエストボディの場合
 * @throws {NotFoundError} 漫画が見つからない場合
 * @returns 更新された漫画
 */
export const updateManga = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = mangaUpdateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid manga data");
	}
	const repo = createMangaRepository(db);
	const manga = await mangaService.updateManga(params.data.id, body.data, repo);
	res.json(manga);
};

/**
 * DELETE /api/manga/:id - 漫画を削除（メタデータのみ、R2ファイルは残る）
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} 漫画が見つからない場合
 */
export const deleteManga = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createMangaRepository(db);
	await mangaService.deleteManga(params.data.id, repo);
	res.status(204).send();
};

/**
 * POST /api/manga/presign - ブラウザからR2へ直接アップロードするための署名付きPUT URLを発行
 * ページ番号順（001.jpg〜N.jpg）の署名付きURLを返す
 * @throws {BadRequestError} 無効なリクエストボディの場合
 * @returns { urls: string[] } 各ページの署名付きPUT URL配列
 */
export const presignMangaUpload = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = mangaPresignBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid presign request");
	}
	const { r2_prefix, page_count } = body.data;
	// ページ番号を3桁ゼロパディングして署名付きPUT URLを並列生成
	const urls = await Promise.all(
		Array.from({ length: page_count }, (_, i) => {
			const page = String(i + 1).padStart(3, "0");
			return getPutPresignedUrl(
				`${r2_prefix}${page}.jpg`,
				"image/jpeg",
				undefined,
				process.env.R2_MEDIA_BUCKET,
			);
		}),
	);
	res.json({ urls });
};
