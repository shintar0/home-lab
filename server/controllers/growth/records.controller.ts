import type { Request, Response } from "express";
import {
	childIdParamSchema,
	recordContentSchema,
} from "../../../validations/growth/records.js";
import { idParamSchema } from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import * as recordsService from "../../services/growth/records.service.js";

/**
 * [GET /api/growth/records] 記録の一覧を取得（child_idでフィルタリング可能）
 * クエリパラメータ:
 *   - child_id: 子供ID（オプション）
 */
export const getRecordsController = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = childIdParamSchema.safeParse(req.query);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const result = await recordsService.getRecords(params.data.child_id, db);
	res.status(200).json(result);
};

export const getRecordByIdController = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = idParamSchema.safeParse(req.params);
	if (!params.success) {
		throw new BadRequestError("Invalid ID parameter");
	}
	const result = await recordsService.getRecordById(params.data.id, db);
	res.status(200).json(result);
};

/**
 * GET /api/growth/records
 * @param req
 * @param res
 */
export const createRecordController = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = recordContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid record data");
	}
	const result = await recordsService.createRecord(body.data, db);
	res.status(201).json(result);
};

export const updateRecordController = async (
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
	const result = await recordsService.updateRecord(
		params.data.id,
		body.data,
		db,
	);
	res.status(200).json(result);
};

export const deleteRecordController = async (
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
