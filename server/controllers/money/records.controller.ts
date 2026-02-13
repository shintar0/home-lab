import type { Request, Response } from "express";
import { idParamSchema } from "../../../validations/common.js";
import { recordContentSchema } from "../../../validations/money.records.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import * as recordsService from "../../services/money/records.service.js";

/**
 * GET /api/money/records - 全レコードを取得
 */
export const getAllRecords = async (
	_: Request,
	res: Response,
): Promise<void> => {
	const records = await recordsService.getRecords(db);
	res.json(records);
};

/**
 * GET /api/money/records/:id - 指定IDのレコードを取得
 */
export const getRecordById = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const record = await recordsService.getRecordById(params.data.id, db);
	res.json(record);
};

/**
 * POST /api/money/records - 新しいレコードを作成
 */
export const createRecord = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = recordContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid record data");
	}
	const createdRecord = await recordsService.createRecord(body.data, db);
	res.status(201).json(createdRecord);
};

/**
 * PUT /api/money/records/:id - 指定IDのレコードを更新
 */
export const updateRecord = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const body = recordContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid record data");
	}
	const updatedRecord = await recordsService.updateRecord(
		params.data.id,
		body.data,
		db,
	);
	res.json(updatedRecord);
};

/**
 * DELETE /api/money/records/:id - 指定IDのレコードを削除
 */
export const deleteRecord = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	await recordsService.deleteRecord(params.data.id, db);
	res.status(204).send();
};
