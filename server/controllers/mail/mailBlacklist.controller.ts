import type { Request, Response } from "express";
import {
	mailBlacklistCreateBodySchema,
	mailBlacklistUpdateBodySchema,
} from "../../../validations/mail/blacklist.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createMailBlacklistRepository } from "../../repositories/mail/mailBlacklist.repository.js";
import * as mailBlacklistService from "../../services/mail/mailBlacklist.service.js";

/**
 * GET /api/mail/blacklist - ブラックリスト一覧を取得
 */
export const getAllMailBlacklist = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const repo = createMailBlacklistRepository(db);
	const result = await mailBlacklistService.getMailBlacklist(repo);
	res.json(result);
};

/**
 * POST /api/mail/blacklist - ブラックリストにメールアドレスを追加
 * @throws {BadRequestError} 無効なリクエストボディの場合
 */
export const createMailBlacklist = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = mailBlacklistCreateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid request body");
	}
	const repo = createMailBlacklistRepository(db);
	const result = await mailBlacklistService.insertMailBlacklist(
		repo,
		body.data,
	);
	res.status(201).json(result);
};

/**
 * PUT /api/mail/blacklist/:id - ブラックリストのエントリを更新
 * @throws {BadRequestError} 無効なIDまたはリクエストボディの場合
 * @throws {NotFoundError} エントリが見つからない場合
 */
export const updateMailBlacklist = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = mailBlacklistUpdateBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid request body");
	}
	const repo = createMailBlacklistRepository(db);
	const result = await mailBlacklistService.updateMailBlacklist(
		repo,
		params.data.id,
		body.data,
	);
	res.json(result);
};

/**
 * DELETE /api/mail/blacklist/:id - ブラックリストからエントリを削除
 * @throws {BadRequestError} 無効なIDの場合
 * @throws {NotFoundError} エントリが見つからない場合
 */
export const deleteMailBlacklist = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createMailBlacklistRepository(db);
	await mailBlacklistService.deleteMailBlacklist(repo, params.data.id);
	res.status(204).send();
};
