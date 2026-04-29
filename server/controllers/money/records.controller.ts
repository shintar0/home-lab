import type { Request, Response } from "express";
import { recordContentSchema } from "../../../validations/money/records.js";
import {
	idParamSchema,
	yearMonthFilterParamsSchema,
} from "../../../validations/util.js";
import { db } from "../../db.js";
import { BadRequestError } from "../../errors/BadRequestError.js";
import { createAssetsRepository } from "../../repositories/money/assets.repository.js";
import { createRecordsRepository } from "../../repositories/money/records.repository.js";
import * as recordsService from "../../services/money/records.service.js";

/**
 * GET /api/money/records - 全レコードを取得
 * クエリパラメータで年月フィルタを指定可能（例: ?start_year=2024&start_month=1&end_year=2024&end_month=12）
 */
export const getAllRecords = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const params = yearMonthFilterParamsSchema.safeParse(req.query);
	if (!params.success) {
		throw new BadRequestError("Invalid query parameters");
	}
	const records = await recordsService.getRecords(
		params.data.start_year,
		params.data.start_month,
		params.data.end_year,
		params.data.end_month,
		createRecordsRepository(db),
	);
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
	const record = await recordsService.getRecordById(
		params.data.id,
		createRecordsRepository(db),
	);
	res.json(record);
};

/**
 * PUT /api/money/records - UPSERT（更新または作成）
 */
export const upsertRecord = async (
	req: Request,
	res: Response,
): Promise<void> => {
	const body = recordContentSchema.safeParse(req.body);
	if (!body.success) {
		throw new BadRequestError("Invalid record data");
	}
	const record = await recordsService.upsertRecord(
		body.data,
		createRecordsRepository(db),
		createAssetsRepository(db),
	);
	res.json(record);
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
	await recordsService.deleteRecord(
		params.data.id,
		createRecordsRepository(db),
		createAssetsRepository(db),
	);
	res.status(204).send();
};
