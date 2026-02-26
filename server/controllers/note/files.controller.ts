import type { Request, Response } from "express";
import { noteFileBodySchema } from "../../../validations/note/files.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import * as filesService from "../../services/note/files.service.js";

/**
 * GET /api/notes - ノートファイルの一覧を取得
 * @returns ノートファイルの配列
 */
export const getAllNoteFiles = async (
	_req: Request,
	res: Response,
): Promise<void> => {
	const noteFiles = await filesService.getNoteFiles(db);
	res.json(noteFiles);
};

/**
 * GET /api/notes/:id - ノートファイルを1件取得
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} ファイルが見つからない場合
 * @returns ノートファイル
 */
export const getNoteFile = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const noteFile = await filesService.getNoteFile(params.data.id, db);
	res.json(noteFile);
};

/**
 * POST /api/notes - ノートファイルを新規作成
 * @throws {BadRequestError} 無効なリクエストボディの場合
 * @returns 作成されたノートファイル
 */
export const createNoteFile = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = noteFileBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid file data");
	}
	const noteFile = await filesService.createNoteFile(body.data, db);
	res.status(201).json(noteFile);
};

/**
 * PUT /api/notes/:id - ノートファイルを更新
 * @throws {BadRequestError} 無効なIDパラメータまたはリクエストボディの場合
 * @throws {NotFoundError} ファイルが見つからない場合
 * @returns 更新されたノートファイル
 */
export const updateNoteFile = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = noteFileBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid file data");
	}
	const noteFile = await filesService.updateNoteFile(
		params.data.id,
		body.data,
		db,
	);
	res.json(noteFile);
};

/**
 * DELETE /api/notes/:id - ノートファイルを削除
 * @throws {BadRequestError} 無効なIDパラメータの場合
 * @throws {NotFoundError} ファイルが見つからない場合
 * @returns 204 No Content
 */
export const deleteNoteFile = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await filesService.deleteNoteFile(params.data.id, db);
	res.status(204).send();
};
