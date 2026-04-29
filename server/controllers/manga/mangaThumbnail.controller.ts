import type { Request, Response } from "express";
import { mangaThumbnailCreateBodySchema } from "../../../validations/manga/thumbnail.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createMangaThumbnailRepository } from "../../repositories/manga/mangaThumbnail.repository.js";
import * as thumbnailService from "../../services/manga/mangaThumbnail.service.js";

/**
 * GET /api/manga/:id/thumbnail - 漫画のサムネイルを取得
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} サムネイルが存在しない場合
 * @returns サムネイルレコード（thumbnail は base64 WebP）
 */
export const getMangaThumbnail = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const result = await thumbnailService.getMangaThumbnail(
		params.data.id,
		createMangaThumbnailRepository(db),
	);
	res.json(result);
};

/**
 * POST /api/manga/:id/thumbnail - 漫画のサムネイルを生成・保存
 * 指定ページをR2から取得してWebPに変換し、DBへupsertする
 * @throws {BadRequestError} 無効なIDまたはリクエストボディの場合
 * @throws {NotFoundError} 漫画が見つからない場合
 * @returns 保存されたサムネイルレコード
 */
export const upsertMangaThumbnail = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = mangaThumbnailCreateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid thumbnail data");
	}
	const result = await thumbnailService.upsertMangaThumbnail(
		params.data.id,
		body.data.source_page,
		createMangaThumbnailRepository(db),
	);
	res.status(201).json(result);
};

/**
 * DELETE /api/manga/:id/thumbnail - 漫画のサムネイルを削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} サムネイルが存在しない場合
 */
export const deleteMangaThumbnail = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await thumbnailService.deleteMangaThumbnail(
		params.data.id,
		createMangaThumbnailRepository(db),
	);
	res.status(204).send();
};
