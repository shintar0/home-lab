import type { Request, Response } from "express";
import { practiceNoteBodySchema } from "../../../validations/golf/practice-notes.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import * as practiceNotesService from "../../services/golf/practice-notes.service.js";

/**
 * GET /api/golf/practice-notes - 全練習日記を取得
 */
export const getAllPracticeNotes = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const notes = await practiceNotesService.getPracticeNotes(db);
	res.json(notes);
};

/**
 * GET /api/golf/practice-notes/:id - 指定IDの練習日記を取得
 */
export const getPracticeNoteById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const note = await practiceNotesService.getPracticeNoteById(
		params.data.id,
		db,
	);
	res.json(note);
};

/**
 * POST /api/golf/practice-notes - 練習日記を新規作成
 */
export const createPracticeNote = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = practiceNoteBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid practice-note data");
	}
	const created = await practiceNotesService.createPracticeNote(body.data, db);
	res.status(201).json(created);
};

/**
 * PUT /api/golf/practice-notes/:id - 指定IDの練習日記を更新
 */
export const updatePracticeNote = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = practiceNoteBodySchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid practice-note data");
	}
	const updated = await practiceNotesService.updatePracticeNote(
		params.data.id,
		body.data,
		db,
	);
	res.json(updated);
};

/**
 * DELETE /api/golf/practice-notes/:id - 指定IDの練習日記を削除
 */
export const deletePracticeNote = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await practiceNotesService.deletePracticeNote(params.data.id, db);
	res.status(204).send();
};
