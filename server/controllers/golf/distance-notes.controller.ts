import type { Request, Response } from "express";
import {
	distanceNoteBodySchema,
	distanceNoteQuerySchema,
} from "../../../validations/golf/distance-notes.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import * as distanceNotesService from "../../services/golf/distance-notes.service.js";

/**
 * GET /api/golf/distance-notes - 距離メモ一覧を取得（?q=キーワードで絞り込み検索可）
 */
export const getAllDistanceNotes = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const query = distanceNoteQuerySchema.safeParse(req.query);
	if (!query.success) {
		throw new BadRequestError("Invalid query parameters");
	}
	const notes = await distanceNotesService.getDistanceNotes(query.data.q, db);
	res.json(notes);
};

/**
 * GET /api/golf/distance-notes/:id - 指定IDの距離メモを取得
 */
export const getDistanceNoteById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const note = await distanceNotesService.getDistanceNoteById(
		params.data.id,
		db,
	);
	res.json(note);
};

/**
 * POST /api/golf/distance-notes - 距離メモを新規作成
 */
export const createDistanceNote = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = distanceNoteBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid distance-note data");
	}
	const created = await distanceNotesService.createDistanceNote(body.data, db);
	res.status(201).json(created);
};

/**
 * PUT /api/golf/distance-notes/:id - 指定IDの距離メモを更新
 */
export const updateDistanceNote = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = distanceNoteBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid distance-note data");
	}
	const updated = await distanceNotesService.updateDistanceNote(
		params.data.id,
		body.data,
		db,
	);
	res.json(updated);
};

/**
 * DELETE /api/golf/distance-notes/:id - 指定IDの距離メモを削除
 */
export const deleteDistanceNote = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await distanceNotesService.deleteDistanceNote(params.data.id, db);
	res.status(204).send();
};
