import type { Request, Response } from "express";
import {
	passwordEntryBodySchema,
	passwordEntryQuerySchema,
} from "../../../validations/password/entries.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createEntriesRepository } from "../../repositories/password/entries.repository.js";
import * as entriesService from "../../services/password/entries.service.js";

/**
 * GET /api/passwords - パスワードエントリの一覧を取得
 * @returns パスワードエントリの配列
 */
export const getAllPasswordEntries = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const query = passwordEntryQuerySchema.safeParse(req.query);
	if (!query.success) {
		throw new BadRequestError("Invalid query parameters");
	}
	const repo = createEntriesRepository(db);
	const entries = await entriesService.getPasswordEntries(repo, {
		q: query.data.q,
		loginType: query.data.loginType,
	});
	res.json(entries);
};

/**
 * POST /api/passwords - パスワードエントリを新規作成
 * @throws {BadRequestError} 無効なリクエストボディの場合
 * @returns 作成されたパスワードエントリ
 */
export const createPasswordEntry = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = passwordEntryBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid entry data");
	}
	const repo = createEntriesRepository(db);
	const entry = await entriesService.createPasswordEntry(body.data, repo);
	res.status(201).json(entry);
};

/**
 * PUT /api/passwords/:id - パスワードエントリを更新
 * @throws {BadRequestError} 無効なIDパラメータまたはリクエストボディの場合
 * @throws {NotFoundError} エントリが見つからない場合
 * @returns 更新されたパスワードエントリ
 */
export const updatePasswordEntry = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = passwordEntryBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid entry data");
	}
	const repo = createEntriesRepository(db);
	const entry = await entriesService.updatePasswordEntry(
		params.data.id,
		body.data,
		repo,
	);
	res.json(entry);
};

/**
 * DELETE /api/passwords/:id - パスワードエントリを削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} エントリが見つからない場合
 * @returns 204 No Content
 */
export const deletePasswordEntry = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const repo = createEntriesRepository(db);
	await entriesService.deletePasswordEntry(params.data.id, repo);
	res.status(204).send();
};
